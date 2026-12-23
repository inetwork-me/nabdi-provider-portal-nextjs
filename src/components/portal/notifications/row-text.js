'use client'

// Title / meta / time line of one notification row (map §2.3 copy table, §6.7, Q15 / Q42). The server sends the item's
// data (seed items win); the words are built here from notifications/list.json. Money is inline (number then ر.س in
// Arabic sentences, LTR isolate); dates are Hijri day + month (Hijri default); times are Riyadh clock times.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatHijri } from '@/lib/dates'
import { formatTime, pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { riyadhDate } from '@/lib/domain/settlement'

const DAY = 86400000
const NEWS = { 'whats-new-modules': 'modules' }

export function useNotificationText(now) {
  const locale = useLocale()
  const t = useTranslations('notifications.rows')
  const th = useTranslations('homeCare.vehicle')
  const tm = useTranslations('finance.methods')
  return React.useMemo(() => {
    const hijri = (iso, weekday = false) => (iso ? formatHijri(riyadhDate(iso), locale, { year: false, weekday }) : '')
    const money = (h) => (h == null ? '' : formatMoney(h, locale, { inline: true }))
    const name = (x) => pick(x, locale)

    /** «رجع 300.00 ر.س لبطاقتها (مدى) خلال 5 إلى 14 يوم عمل» / "SAR 300.00 back to her card (mada) in 5 to 14 working days". */
    const refundPhrase = (d, sex) => {
      if (!d.amountHalalas) return null
      const amount = money(d.amountHalalas)
      if (d.destination === 'wallet' || d.etaKey === 'wallet') return t('offerRefund.wallet', { amount, sex })
      if (d.method === 'tamara' || d.etaKey === 'tamara') return t('offerRefund.tamara', { amount })
      const method = d.method && d.method !== 'card' ? tm(d.method === 'applepay' ? 'applePay' : d.method) : ''
      return t(method ? 'offerRefund.cardMethod' : 'offerRefund.card', { amount, sex, method })
    }
    const offerText = (row) => {
      const d = row.data ?? {}
      const ns = { 'offer-accepted': 'offerAccepted', 'visit-offer-accepted': 'visitOfferAccepted', 'offer-declined': 'offerDeclined', 'visit-offer-declined': 'visitOfferDeclined', 'offer-expired': 'offerExpired', 'visit-offer-expired': 'visitOfferExpired' }[row.kind]
      const sex = d.sex === 'f' ? 'f' : 'm'
      const base = { patient: name(d.patient) || '—', service: name(d.service) || '—', sex }
      const title = t(`${ns}.title`, { sex })
      if (!d.patient) return { title, meta: '' }
      if (row.kind.endsWith('accepted')) {
        return { title, meta: t(`${ns}.meta`, { ...base, when: d.startsAt ? `${hijri(d.startsAt, true)} ${formatTime(d.startsAt, locale)}` : '' }) }
      }
      const refund = refundPhrase(d, sex)
      return { title, meta: refund ? t(`${ns}.meta`, { ...base, refund }) : t(`${ns}.metaNoRefund`, base) }
    }

    /** → { title, meta } */
    const text = (row) => {
      const d = row.data ?? {}
      switch (row.kind) {
        case 'booking-request':
          return {
            title: t('bookingRequest.title'),
            meta: d.patient
              ? t('bookingRequest.meta', {
                  patient: name(d.patient),
                  service: name(d.service),
                  slot: d.startsAt ? `${hijri(d.startsAt, true)} ${formatTime(d.startsAt, locale)}` : '',
                  minutes: Math.max(0, d.minutesLeft ?? 0),
                })
              : '',
          }
        case 'visit-late':
          return {
            title: t('visitLate.title'),
            meta: d.patient ? t('visitLate.meta', { practitioner: name(d.practitioner), patient: name(d.patient), sex: d.practitionerSex === 'f' ? 'f' : 'm', minutes: d.lateMin ?? 0 }) : '',
          }
        case 'review-new':
          return {
            title: t('reviewNew.title', { stars: d.rating ?? 0 }),
            meta: d.service ? t('reviewNew.meta', { patient: name(d.reviewer) || '—', service: name(d.service), hours: Math.max(0, d.hoursLeft ?? 0) }) : '',
          }
        case 'settlement-sent':
          return {
            title: t('settlementSent.title', { amount: money(d.amountHalalas ?? 0) }),
            meta: t('settlementSent.meta', { from: hijri(d.week), to: hijri(d.to), bank: name(d.bank) }).replace(/ · $/, ''),
          }
        case 'refund-request': {
          const days = d.dueAt ? Math.max(1, Math.ceil((Date.parse(d.dueAt) - Date.parse(now)) / DAY)) : 2
          return { title: t('refundRequest.title'), meta: d.patient ? t('refundRequest.meta', { patient: name(d.patient), amount: money(d.amountHalalas), days }) : '' }
        }
        case 'schedule-conflict': {
          const [a, b] = d.branches ?? []
          return { title: t('scheduleConflict.title'), meta: d.doctor ? t('scheduleConflict.meta', { doctor: name(d.doctor), date: hijri(d.date, true), branchA: name(a), branchB: name(b) }) : '' }
        }
        case 'service-decision':
          return d.outcome === 'rejected'
            ? { title: t('serviceDecision.titleRejected'), meta: t('serviceDecision.metaRejected', { service: name(d.service) }) }
            : { title: t('serviceDecision.title'), meta: d.service ? t('serviceDecision.meta', { service: name(d.service), price: money(d.priceHalalas) }) : '' }
        case 'sign-in-new-device':
          return { title: t('signInNewDevice.title'), meta: t('signInNewDevice.metaDevice', { name: name(d.user), device: name(d.device), place: name(d.place) }) }
        case 'invite-pending':
          return {
            title: t('invitePending.title', { name: name(d.user), sex: d.sex === 'f' ? 'f' : 'm' }),
            meta: d.expired ? t('invitePending.metaExpired') : t('invitePending.meta', { days: Math.max(1, d.daysLeft ?? 1) }),
          }
        case 'news':
          return { title: t('news.title'), meta: NEWS[d.key] ? t(`news.${NEWS[d.key]}`) : '' }
        case 'bank-change':
          return d.outcome === 'rejected'
            ? { title: t('bankChange.titleRejected'), meta: t('bankChange.metaRejected', { last4: d.last4 ?? '' }) }
            : { title: t('bankChange.titleVerified'), meta: t('bankChange.metaVerified', { last4: d.last4 ?? '', date: hijri(d.fromWeek) }) }
        // v1.2 vehicles (C 2058:19647 / 19666 / 19683 · EN 2059:19667 / 19686 / 19703). Codes stay Latin; Hijri day + month.
        case 'vehicle-kit-missing':
          return {
            title: t('vehicleKitMissing.title'),
            meta: d.patient
              ? t('vehicleKitMissing.meta', { patient: name(d.patient), time: d.visitTime ? formatTime(`2026-01-01T${d.visitTime}:00+03:00`, locale) : '', kit: name(d.kit) || '', code: d.vehicleCode ?? '' })
              : '',
          }
        case 'vehicle-out-of-service':
          return {
            title: t('vehicleOutOfService.title'),
            meta: d.vehicleCode
              ? [
                  t('vehicleOutOfService.meta', { type: d.type ? th(`type.${d.type}`) : '', code: d.vehicleCode, until: hijri(d.until) }).trim(),
                  d.visitDate ? t('vehicleOutOfService.visit', { service: d.visitService ?? 'other', day: hijri(d.visitDate) }) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : '',
          }
        case 'vehicle-doc-due':
          return {
            title: t('vehicleDocDue.title'),
            meta: d.vehicleCode && d.doc ? t(`vehicleDocDue.meta.${d.doc}`, { code: d.vehicleCode, date: hijri(d.date), n: Math.max(0, d.days ?? 0) }) : '',
          }
        // v1.3 Cancel with options (C 2026:5575 · EN 2031:22097): what the patient did with a suggestion. Drawn: Hind
        // (offer-accepted), Majed (offer-declined), Amal (visit-offer-expired); the other three are the same voice per module.
        case 'offer-accepted':
        case 'visit-offer-accepted':
        case 'offer-declined':
        case 'visit-offer-declined':
        case 'offer-expired':
        case 'visit-offer-expired':
          return offerText(row)
        default:
          return { title: '', meta: '' }
      }
    }

    /** «قبل 3 دقايق · العزيزية» / «8:05 ص · المالية» / «1 رجب · المستخدمون» */
    const timeLine = (row) => {
      const tm = row.time ?? {}
      const time =
        tm.kind === 'minutes' ? t('time.minutesAgo', { n: tm.n }) : tm.kind === 'hours' ? t('time.hoursAgo', { n: tm.n }) : tm.kind === 'date' ? hijri(tm.at) : formatTime(tm.at ?? row.at, locale)
      const src = row.source?.key === 'branch' ? name(row.source.branch) : row.source?.key ? t(`source.${row.source.key}`) : ''
      return src ? t('time.line', { time, source: src }) : time
    }

    const actionLabel = (row) => {
      const a = row.action
      if (!a) return null
      const ns = { 'booking-request': 'bookingRequest', 'visit-late': 'visitLate', 'review-new': 'reviewNew', 'settlement-sent': 'settlementSent', 'refund-request': 'refundRequest', 'schedule-conflict': 'scheduleConflict', 'sign-in-new-device': 'signInNewDevice', 'invite-pending': 'invitePending', 'bank-change': 'bankChange', 'vehicle-kit-missing': 'vehicleKitMissing', 'vehicle-out-of-service': 'vehicleOutOfService', 'vehicle-doc-due': 'vehicleDocDue', 'offer-accepted': 'offerAccepted', 'offer-declined': 'offerDeclined', 'offer-expired': 'offerExpired', 'visit-offer-accepted': 'visitOfferAccepted', 'visit-offer-declined': 'visitOfferDeclined', 'visit-offer-expired': 'visitOfferExpired' }[row.kind]
      if (!ns) return null
      if (a.key === 'notMe' && a.disabled) return t('signInNewDevice.done')
      return t(`${ns}.action`)
    }

    return { text, timeLine, actionLabel, name, dayDate: (iso) => hijri(iso) }
  }, [locale, t, th, tm, now])
}
