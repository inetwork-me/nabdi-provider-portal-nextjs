import 'server-only'
import { readCollection } from './store'
import { ratesOf } from '@/lib/domain/commission'

/**
 * The commission / fee rates of the org contract (review S8: ONE source, `org.commission` in data; Wave 6 Settings ›
 * Contract edits it). Every server money read / write passes these `rates` to the pure functions.
 */
export async function contractRates() {
  const org = await readCollection('org')
  return ratesOf(org?.commission)
}
