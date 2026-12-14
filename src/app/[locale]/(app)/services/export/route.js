import { connection } from 'next/server'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { fail } from '@/lib/server/http'
import { canReadServices, catalogPage } from '@/lib/server/services'
import { parseCatalogParams } from '@/components/portal/services/params'

// GET /{locale}/services/export?q=&category=&visit= → «صدّر القائمة» (My services) as CSV, the same filters as the
// table (all pages). UTF-8 with BOM (Excel reads Arabic); prices in SAR incl. VAT, 2 decimals. Mock download, like
// the lead's export-log (there is no catalog export action in the plumbing).
const cell = (v) => {
  const t = v == null ? '' : String(v)
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}
const HEAD = {
  ar: ['الخدمة', 'الفئة', 'نوع الزيارة', 'المدة (دقيقة)', 'السعر شامل الضريبة (ر.س)', 'الحالة', 'ظاهرة'],
  en: ['Service', 'Category', 'Visit type', 'Duration (min)', 'Price incl. VAT (SAR)', 'Status', 'Visible'],
}

export async function GET(request, { params }) {
  await connection()
  const s = await getSession()
  if (!canReadServices(s)) return fail('forbidden', 403)
  const { locale: l } = await params
  const locale = l === 'en' ? 'en' : 'ar'
  const u = new URL(request.url)
  const f = parseCatalogParams(Object.fromEntries(u.searchParams))
  const { rows } = await catalogPage(s, { q: f.q, category: f.category, visitType: f.visit, page: 1, perPage: 10000 })
  const t = await getTranslations({ locale, namespace: 'services' })
  const yes = locale === 'ar' ? 'نعم' : 'Yes'
  const no = locale === 'ar' ? 'لا' : 'No'
  const lines = rows.map((r) => [r.name?.[locale] ?? r.id, t(`category.${r.category}`), t(`visitType.${r.visitType ?? 'clinic'}`), r.durationMin, (r.priceHalalas / 100).toFixed(2), t(`status.${r.status}`), r.visible === false ? no : yes])
  const csv = '﻿' + [HEAD[locale], ...lines].map((x) => x.map(cell).join(',')).join('\r\n')
  return new Response(csv, {
    headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="services-${locale}.csv"`, 'cache-control': 'no-store' },
  })
}
