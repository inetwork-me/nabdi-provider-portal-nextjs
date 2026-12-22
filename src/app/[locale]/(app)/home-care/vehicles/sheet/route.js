import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { fail, ok } from '@/lib/server/http'
import { vehicleAccess } from '@/lib/server/homecare'
import { vehicleDetail, vehicleForm, vehicleFormOptions } from '@/lib/server/vehicles'

// GET /{locale}/home-care/vehicles/sheet?code=HC-01 → the data the vehicle overlays need when they open outside the
// vehicle page (row menu on the list, Visits): { detail (vehicleDetail), form (Edit prefill, manage only), options (Add /
// Edit sheet options, manage only), today (demo date) }. Without `code`: { options } for the Add sheet. Field users: their own vehicle
// only (vehicleDetail → null → 404). Receptionist / doctor / accountant: 403.
export async function GET(request) {
  await connection()
  const s = await getSession()
  if (vehicleAccess(s) === 'none') return fail('forbidden', 403)
  const code = new URL(request.url).searchParams.get('code') ?? ''
  if (!code) {
    const options = await vehicleFormOptions(s)
    return options ? ok({ options, today: nowFor(s.settings).slice(0, 10) }) : fail('forbidden', 403)
  }
  const detail = await vehicleDetail(s, code)
  if (!detail) return fail('notFound', 404)
  const [form, options] = detail.mode === 'manage' ? await Promise.all([vehicleForm(s, code), vehicleFormOptions(s)]) : [null, null]
  return ok({ detail, form, options, today: nowFor(s.settings).slice(0, 10) })
}
