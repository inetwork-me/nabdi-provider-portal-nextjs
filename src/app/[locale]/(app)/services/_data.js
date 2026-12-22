import 'server-only'
import { serviceFormOptions } from '@/lib/server/services'

/** Add service sheet options: clinics (Nabdi specialties) + the session branches with their short names + v1.2 kits. */
export async function overlayOptions(s) {
  const { clinics, kits } = await serviceFormOptions(s)
  return { clinics, kits, branches: s.branches.map((b) => ({ id: b.id, name: b.name, short: b.short ?? null })) }
}
