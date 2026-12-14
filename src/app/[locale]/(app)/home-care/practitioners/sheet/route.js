import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { fail, ok } from '@/lib/server/http'
import { formOptions, homeCareTabsFor, practitionerSheet } from '@/lib/server/homecare'

// GET /{locale}/home-care/practitioners/sheet?id=pr-mona → the Practitioner sheet data (builder B, Wave 4):
// practitionerSheet(s, id) + options{ districts, branches, dailyLimits, professions, services } for the Edit sheet.
// Lets the profile sheet open from any page (Practitioners tab, Dispatch «الممارسون اليوم» of builder A). Same guards
// as the Practitioners tab (practitioners flow; module on; branch scope). No raw mobile anywhere (S10): mobileMasked /
// mobileLast4 only; edit-practitioner keeps the stored number unless a new one is sent.
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (!homeCareTabsFor(s).includes('practitioners')) return fail('forbidden', 403)
  const id = new URL(request.url).searchParams.get('id') ?? ''
  const sheet = await practitionerSheet(s, id)
  if (!sheet) return fail('notFound', 404)
  const o = await formOptions(s)
  const options = {
    districts: o.districts,
    branches: o.branches,
    dailyLimits: o.dailyLimits,
    professions: o.professions,
    services: o.services.map((x) => ({ id: x.id, key: x.key })),
  }
  return ok({ ...sheet, options })
}
