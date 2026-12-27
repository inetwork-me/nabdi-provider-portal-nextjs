'use client'

// New booking step bodies. Only step 4 is drawn (29:9824 / EN 35:21122); steps 1, 2, 3 and 5 are composed from DS
// parts per map §8.10 (design gap, reported):
//   1 Patient  — SearchInput + RadioGroup of RadioCards (name, «رقم الملف 208114 · 34 سنة»); «مريض جديد» Outline,
//                disabled with a tooltip (no patient module: files open in the hospital system).
//   2 Service  — SearchInput + RadioGroup of RadioCards (name, «30 دقيقة · 250 ر.س», specialty).
//   3 Doctor   — RadioGroup of RadioCards (user icon, name, «أقرب وقت فاضي: …» from slotsFor).
//   4 Time     — as drawn: info Alert + TimeSlotPicker (Hijri first, Sunday-first week, Friday closed) + the shared
//                Date Picker behind «تواريخ ثانية».
//   5 Confirm  — SummaryBox of the booking + SendToPatient (channels from the patient's mask; never contacts).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { RadioGroup } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { RadioCard } from '@/components/nabdi/radio-card'
import { SearchInput } from '@/components/nabdi/search-input'
import { TimeSlotPicker } from '@/components/nabdi/time-slot-picker'
import { DatePicker } from '@/components/nabdi/date-picker'
import { SummaryBox } from '@/components/portal/summary-box'
import { SendToPatient } from '@/components/portal/send-to-patient'
import { slotLabel, sundayOf } from './booking-format'

const MAX_RESULTS = 6
const norm = (s) => String(s ?? '').trim().toLowerCase()

function StepTitle({ children }) {
  return <h2 className="type-title text-foreground">{children}</h2>
}

function ListSkeleton({ rows = 2, label }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      {label && <span className="sr-only">{label}</span>}
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className="h-[74px] w-full rounded-xl" />
      ))}
    </div>
  )
}

function Blocked({ reason, label, children }) {
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} className="inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {children}
      </span>
    </SimpleTooltip>
  )
}

export { Blocked }

/** Step 1 · Patient. */
export function PatientStep({ patients, value, onChange }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking.patient')
  const [q, setQ] = React.useState('')
  const needle = norm(q)
  const hits = patients.filter((p) => !needle || p.fileNo?.includes(needle) || norm(p.name?.ar).includes(needle) || norm(p.name?.en).includes(needle))
  // The chosen patient stays first, so the selection is always visible.
  const chosen = hits.find((p) => p.id === value)
  const shown = [...(chosen ? [chosen] : []), ...hits.filter((p) => p.id !== value)].slice(0, MAX_RESULTS)
  return (
    <div data-tour="booking-patient" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <StepTitle>{t('title')}</StepTitle>
        <Blocked reason={t('newPatientHint')} label={t('newPatient')}>
          <Button variant="outline" disabled tabIndex={-1} aria-hidden="true">
            <Icon name="user-add" />
            {t('newPatient')}
          </Button>
        </Blocked>
      </div>
      <SearchInput data-tour="booking-patient-search" shortcut={false} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
      {shown.length ? (
        <RadioGroup data-tour="booking-patient-list" value={value ?? ''} onValueChange={onChange} aria-label={t('results')} className="grid gap-3 lg:grid-cols-2">
          {shown.map((p) => (
            <RadioCard
              key={p.id}
              value={p.id}
              icon="user"
              className="h-full"
              title={pick(p.name, locale)}
              description={[t('fileNo', { no: p.fileNo }), p.age != null && t('age', { n: p.age })].filter(Boolean).join(' · ')}
            />
          ))}
        </RadioGroup>
      ) : (
        <p role="status" className="type-body-sm text-muted-foreground">{t('noResults')}</p>
      )}
    </div>
  )
}

/** Step 2 · Service (limited to the prefilled doctor's clinic, when one came in the URL). */
export function ServiceStep({ services, value, onChange }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking.service')
  const [q, setQ] = React.useState('')
  const needle = norm(q)
  const hits = services.filter((x) => !needle || [x.name, x.group].some((n) => norm(n?.ar).includes(needle) || norm(n?.en).includes(needle)))
  return (
    <div data-tour="booking-service" className="flex flex-col gap-5">
      <StepTitle>{t('title')}</StepTitle>
      <SearchInput shortcut={false} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search')} aria-label={t('search')} />
      {hits.length ? (
        <RadioGroup data-tour="booking-service-list" value={value ?? ''} onValueChange={onChange} aria-label={t('list')} className="grid gap-3 lg:grid-cols-2">
          {hits.map((x) => (
            <RadioCard
              key={x.id}
              value={x.id}
              icon="health"
              className="h-full"
              title={pick(x.name, locale)}
              description={[pick(x.group, locale), t('minutes', { n: x.durationMin }), formatMoney(x.priceHalalas, locale, { decimals: 'auto', inline: true })].filter(Boolean).join(' · ')}
            />
          ))}
        </RadioGroup>
      ) : (
        <p role="status" className="type-body-sm text-muted-foreground">{t('noResults')}</p>
      )}
    </div>
  )
}

/** Step 3 · Doctor (doctors of the service's clinic + their next free slot). */
export function DoctorStep({ doctors, nextFree, loading, value, onChange }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking.doctor')
  const tl = useTranslations('bookings.newBooking.time')
  return (
    <div data-tour="booking-doctor" className="flex flex-col gap-5">
      <StepTitle>{t('title')}</StepTitle>
      {loading ? (
        <ListSkeleton rows={Math.max(1, doctors.length)} label={tl('loading')} />
      ) : (
        <RadioGroup data-tour="booking-doctor-list" value={value ?? ''} onValueChange={onChange} aria-label={t('list')} className="grid gap-3 lg:grid-cols-2">
          {doctors.map((d) => {
            const nf = nextFree?.[d.id]
            return (
              <RadioCard
                key={d.id}
                value={d.id}
                icon="user"
                className="h-full"
                title={pick(d.name, locale)}
                description={[d.room && t('room', { room: d.room }), nf ? t('nextFree', { when: slotLabel(nf.date, nf.time, locale) }) : t('noFree')].filter(Boolean).join(' · ')}
              />
            )
          })}
        </RadioGroup>
      )}
    </div>
  )
}

/** Step 4 · Time (as drawn). */
export function TimeStep({ doctor, slots, loading, today, windowEnd, date, onDate, time, onTime }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking.time')
  const [picker, setPicker] = React.useState(false)
  const dayDisabled = React.useCallback(
    (iso) => {
      const s = slots?.[iso]
      return !s || s.closed || iso < today || [...s.morning, ...s.evening].every((x) => x.booked)
    },
    [slots, today],
  )
  return (
    <div data-tour="booking-time" className="flex flex-col gap-5">
      <StepTitle>{t('title')}</StepTitle>
      <Alert variant="info">
        <AlertDescription>{t('locked')}</AlertDescription>
      </Alert>
      {loading || !slots ? (
        <div role="status" className="flex flex-col gap-4 rounded-xl border border-border p-5">
          <span className="sr-only">{t('loading')}</span>
          <Skeleton className="h-5 w-56" />
          <div className="flex justify-between gap-2">
            {Array.from({ length: 7 }, (_, i) => (
              <Skeleton key={i} className="h-[76px] w-14 rounded-lg" />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-10 w-24 rounded-lg" />
            ))}
          </div>
        </div>
      ) : (
        <div className="relative">
          <TimeSlotPicker
            key={date ? sundayOf(date) : 'none'}
            className="max-w-none shadow-xs"
            start={sundayOf(date ?? today)}
            minDate={sundayOf(today)}
            date={date}
            onDateChange={onDate}
            time={time}
            onTimeChange={onTime}
            showContinue={false}
            title={t('pickWith', { doctor: pick(doctor?.name, locale) })}
            getSlots={(iso) => slots[iso] ?? { morning: [], evening: [] }}
            isDayDisabled={dayDisabled}
            onMoreDates={() => setPicker(true)}
            strikeBooked={false}
          />
          {/* The shared Date Picker (Hijri first, remembered calendar) for dates past the visible week. */}
          <DatePicker
            open={picker}
            onOpenChange={setPicker}
            value={date}
            onChange={(iso) => onDate(iso)}
            today={today}
            minDate={today}
            maxDate={windowEnd}
            disabled={dayDisabled}
          >
            <span aria-hidden="true" className="pointer-events-none absolute start-5 top-[196px] size-px" />
          </DatePicker>
          {/* Review S10: a booking channel switched off for the branch closes the day with reason 'channelOff'. */}
          {date && dayDisabled(date) && (
            <p role="status" className="mt-3 type-body-sm text-muted-foreground">
              {slots?.[date]?.reason === 'channelOff' ? t('channelOff') : t('noSlots')}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** Step 5 · Confirm: what will be booked + where the details go. */
export function ConfirmStep({ patient, service, doctor, date, time, channel, note, send, onSend }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking')
  const tc = useTranslations('bookings.channel')
  const ch = patient?.channels ?? {}
  const channels = [
    { key: 'sms', detail: t('confirm.onMobile'), disabledReason: ch.sms ? undefined : t('confirm.noMobile') },
    { key: 'whatsapp', detail: t('confirm.onMobile'), disabledReason: ch.whatsapp ? undefined : t('confirm.noMobile') },
    { key: 'email', detail: t('confirm.onEmail'), disabledReason: ch.email ? undefined : t('confirm.noEmail') },
    { key: 'app', detail: t('confirm.onApp'), disabledReason: ch.app ? undefined : t('confirm.noApp') },
  ]
  const lines = [
    { key: 'patient', label: t('summary.patient'), value: patient ? `${pick(patient.name, locale)} · ${t('patient.fileNo', { no: patient.fileNo })}` : '—' },
    { key: 'service', label: t('summary.service'), value: service ? t('summary.serviceLine', { service: pick(service.name, locale), minutes: service.durationMin }) : '—' },
    { key: 'doctor', label: t('summary.doctor'), value: pick(doctor?.name, locale) || '—' },
    { key: 'time', label: t('summary.time'), value: slotLabel(date, time, locale) || '—' },
    { key: 'price', label: t('summary.price'), value: service ? formatMoney(service.priceHalalas, locale, { decimals: 'auto' }) : '—' },
    { key: 'channel', label: t('summary.channel'), value: tc(channel) },
  ]
  if (note?.trim()) lines.push({ key: 'note', label: t('summary.note'), value: note.trim() })
  return (
    <div className="flex flex-col gap-5">
      <StepTitle>{t('confirm.title')}</StepTitle>
      {/* S5 85:24816: values Label sm, like the side card. */}
      <SummaryBox lines={lines} className="gap-3 [&_dd]:type-label-sm" />
      {/* The booking is confirmed by the page footer, so SendToPatient shows no button row (hideActions). */}
      <SendToPatient
        hideActions
        className="shadow-none"
        title={t('confirm.sendTitle')}
        description={t('confirm.sendDescription')}
        channels={channels}
        value={send}
        onChange={onSend}
      />
    </div>
  )
}
