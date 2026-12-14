import 'server-only'
import { serviceFormOptions } from '@/lib/server/services'

/** Add service sheet options: clinics (Nabdi specialties) + the session branches with their short names. */
export async function overlayOptions(s) {
  const { clinics } = await serviceFormOptions(s)
  return { clinics, branches: s.branches.map((b) => ({ id: b.id, name: b.name, short: b.short ?? null })) }
}
