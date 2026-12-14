import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { canReadServices, logFor } from '@/lib/server/services'

const cell = (v) => {
  const t = v == null ? '' : String(v)
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
const money = (v) => (typeof v === 'number' ? (v / 100).toFixed(2) : v ?? '')

/**
 * GET ?locale=ar|en&days=30|all&service=<id>&result=<result> → the Change log as CSV («صدّر السجل», mock download).
 * Same rows and filters as logFor(s, …). UTF-8 with BOM (Excel reads Arabic). Prices in SAR (2 decimals).
 */
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!canReadServices(s)) return fail('forbidden', 403)
  const u = new URL(request.url)
  const locale = u.searchParams.get('locale') === 'en' ? 'en' : 'ar'
  const days = u.searchParams.get('days') === 'all' ? 'all' : Number(u.searchParams.get('days')) || 30
  const { rows } = await logFor(s, { days, serviceId: u.searchParams.get('service') || null, result: u.searchParams.get('result') || 'all' })
  const head = locale === 'ar' ? ['التاريخ', 'الخدمة', 'التغيير', 'من', 'إلى', 'بواسطة', 'النتيجة'] : ['Date', 'Service', 'Change', 'From', 'To', 'By', 'Result']
  const lines = rows.map((r) => [r.at, r.serviceName?.[locale] ?? r.serviceId, r.kind, r.kind === 'price' || r.kind === 'new' ? money(r.from) : r.from, r.kind === 'price' || r.kind === 'new' ? money(r.to) : r.to, r.byPerson?.name?.[locale] ?? r.by, r.result])
  const csv = '﻿' + [head, ...lines].map((l) => l.map(cell).join(',')).join('\r\n')
  return new Response(csv, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="services-log-${locale}.csv"`, 'cache-control': 'no-store' } })
}
