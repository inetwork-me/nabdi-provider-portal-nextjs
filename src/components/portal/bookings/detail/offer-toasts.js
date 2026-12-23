'use client'

// v1.3 booking toasts (A 118:30422 … 30593 / EN 122:34631 … 34773), keys `bookings.toasts.timeOffer.*`, picked from the
// `toast` key a route returns: 'sent' · 'withdrawn' · 'cancelled.wallet' | 'cancelled.card' | 'cancelled.none' (the
// server folds Tamara into 'card'; money.etaKey 'tamara' picks the Tamara line) · demo answers 'accepted' |
// 'declined' | 'expired' (money from the response). Tones as drawn: sent / accepted / cancelled = success,
// declined / withdrawn = info, expired = warning.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { notify } from '@/components/nabdi/notify'
import { sexOf } from '../requests/format'
import { firstOf, useOfferFormat } from './offer-format'

/** 'wallet' | 'card' | 'tamara' | 'none' from a route's money block. */
export const moneyKind = (money) => (!money?.amountHalalas ? 'none' : money.etaKey === 'tamara' ? 'tamara' : money.destination === 'wallet' ? 'wallet' : 'card')

/** const toast = useOfferToast(); toast(res, booking) → shows the toast for res.toast (no-op for unknown keys). */
export function useOfferToast() {
  const t = useTranslations('bookings.toasts.timeOffer')
  const f = useOfferFormat()
  return React.useCallback(
    (res, booking) => {
      if (!res?.toast) return
      const b = res.booking ?? booking
      const p = booking?.patient ?? b?.patient
      const base = { first: firstOf(p, f.locale), sex: sexOf(p) }
      const [key] = String(res.toast).split('.')
      const kind = moneyKind(res.money)
      const amount = f.money(res.money?.amountHalalas)
      switch (key) {
        case 'sent':
          return notify.success(t('sent.title', base), { description: t('sent.body', { ...base, deadline: f.whenLong(res.deadline ?? b?.timeOffer?.deadline) }) })
        case 'accepted':
          return notify.success(t('accepted.title', { ...base, when: f.whenLong(b?.startsAt) }), { description: t('accepted.body', base) })
        case 'declined':
          return notify.info(t('declined.title', base), { description: t(`declined.${kind}`, { ...base, amount }) })
        case 'expired':
          return notify.warning(t('expired.title', base), { description: t(`expired.${kind}`, { ...base, amount }) })
        case 'withdrawn':
          return notify.info(t('withdrawn.title'), { description: t('withdrawn.body', { ...base, when: f.whenLong(b?.startsAt) }) })
        case 'cancelled':
          return notify.success(t('cancelled.title'), { description: t(`cancelled.${kind}`, { ...base, amount }) })
        default:
          return undefined
      }
    },
    [t, f],
  )
}
