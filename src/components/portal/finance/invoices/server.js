import 'server-only'
import { readCollection } from '@/lib/server/store'

// Builder B server helpers. patientPub (lib/server/finance) carries no sex, but the drawn Arabic copy is gendered
// («على جوالها المسجّل», «رسالة للمريضة», «بلّغناها»; Wave 4 D14 pattern). Adds `sex` only (never a contact).

/** Returns a function that adds `sex` ('m' | 'f') to a patientPub object (null stays null). */
export async function patientSexer() {
  const patients = await readCollection('patients')
  const sex = new Map(patients.map((p) => [p.id, p.sex === 'f' ? 'f' : 'm']))
  // Once patientPub carries `sex` itself (server), it is kept as is.
  return (pub) => (!pub || pub.sex ? pub : { ...pub, sex: sex.get(pub.id) ?? 'm' })
}

/** paymentsTab rows carry no instalments (Tamara · 4 دفعات, as drawn): id → instalments of the payment rows. */
export async function paymentInstalments() {
  const payments = await readCollection('payments')
  const map = new Map(payments.filter((p) => p.instalments > 1).map((p) => [p.id, p.instalments]))
  return (id) => map.get(id) ?? null
}

