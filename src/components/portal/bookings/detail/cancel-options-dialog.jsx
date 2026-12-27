'use client'

// v1.3 «وش تبي تسوي بموعد …؟» (Cancel with options, file A section 114:28126; EN 120:30470 …). Replaces the old Cancel
// alert (31:10986) on every booking cancel entry point (detail «ألغِ الحجز», List row ⋯, calendar → detail).
//   mode="options" (default): Choice Rows «اقترح موعد ثاني» (preselected) / «ألغِ الموعد».
//     Suggest (114:28532): picker «اختر لين 3 أوقات» → chips «الأوقات اللي بنرسلها له» → note → reply-by Alert Info
//       (24 h, or «يرد لين اليوم 12:00 م» when the deadline is today, 115:28730) → «لو رفض أو ما رد، وين يرجع المبلغ؟»
//       Radio Cards + paid hint (hidden when nothing was paid online) → channel line → «أرسل الاقتراح».
//     Cancel (114:28710 / 114:28894 / 114:29045): reason Select + hint → note → «وين يرجع المبلغ؟» Radio Cards + refund
//       summary, or the nothing-paid Alert (Omar) → channel line → Destructive «ألغِ الموعد».
//     Too late (115:29202, start < 2 h): Suggest disabled with the reason, Cancel preselected. No free time (not drawn,
//     brief §9.2): Suggest disabled «ما فيه أوقات فاضية قريبة…». Slot taken (409, 115:29024): the time shows Booked,
//     leaves the picks, Destructive Alert above the picker; the rest stay picked.
//   mode="cancel-now" (115:29364): waiting booking, no Choice Rows, destination preset from the offer + hint,
//     Destructive «ألغِ الحين».
// 1440 = Dialog lg (720); 768 and 390 = Bottom Sheet (brief §9.3: the frames 115:29609 … draw a sheet at 768 too), xl
// fields, stacked xl buttons with the primary first. Inputs survive Suggest ↔ Cancel. Channels come from the check
// read (never app-only; no contacts shown). Toasts: offer-toasts.js from the route's `toast` key.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { dayOf } from '@/lib/domain/bookings'
import { weekStart } from '@/lib/domain/settlement'
import { BOOKING_REASONS, MAX_TIMES } from '@/lib/domain/time-offer'
import { pick } from '@/lib/format'
import { postAction } from '@/lib/client/api'
import { useBookingAction } from '@/hooks/use-booking-action'
import { useMediaQuery } from '@/hooks/use-media-query'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { notify } from '@/components/nabdi/notify'
import { FilterChip } from '@/components/nabdi/filter-chip'
import { RadioCard } from '@/components/nabdi/radio-card'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { nameOf, sexOf } from '../requests/format'
import { rescheduleSlots } from './slots-action'
import { OfferSlotPicker } from './offer-slot-picker'
import { firstOf, useOfferFormat } from './offer-format'
import { useOfferToast } from './offer-toasts'

const DAYS = 35
const TAMARA_INSTALMENTS = 4
const URL_OFFER = '/api/actions/bookings/offer-times'

/** Dialog at ≥1024, Bottom Sheet below (the v1.3 frames draw the 768 variant as a sheet). */
export const useOfferDesktop = () => useMediaQuery('(min-width: 1024px)')

function Line({ icon = 'sms', children }) {
  return (
    <p className="flex items-start gap-2 type-body-sm text-muted-foreground">
      <Icon name={icon} size={16} className="mt-1 shrink-0" aria-hidden="true" />
      <span className="min-w-0">{children}</span>
    </p>
  )
}

function SummaryRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className="min-w-0 flex-1 text-muted-foreground">{label}</dt>
      <dd className="shrink-0 type-label-sm text-foreground">{value}</dd>
    </div>
  )
}

/** <CancelOptionsDialog booking={joined | null} serverNow mode="options"|"cancel-now" onOpenChange /> — open while set. */
export function CancelOptionsDialog({ booking, serverNow, mode = 'options', onOpenChange }) {
  const t = useTranslations('bookings.offers.dialog')
  const tr = useTranslations('bookings.offers.reasons')
  const tn = useTranslations('bookings.offers.cancelNow')
  const f = useOfferFormat()
  const { locale } = f
  const desktop = useOfferDesktop()
  const xl = desktop ? 'default' : 'xl'
  const { run, pending, errorText } = useBookingAction()
  const toast = useOfferToast()
  const id = React.useId()

  const [shown, setShown] = React.useState(booking)
  if (booking && booking !== shown) setShown(booking)
  const b = booking ?? shown
  const p = b?.patient
  const sex = sexOf(p)
  const first = firstOf(p, locale)
  const doctor = pick(b?.doctor?.name, locale)
  const now = Date.parse(serverNow)
  const today = dayOf(serverNow)
  const start = weekStart(today)
  const cancelNow = mode === 'cancel-now'

  const [check, setCheck] = React.useState(null)
  const [slots, setSlots] = React.useState(null)
  const [choice, setChoice] = React.useState(null)
  const [date, setDate] = React.useState(null)
  const [picks, setPicks] = React.useState([])
  const [taken, setTaken] = React.useState(() => new Set())
  const [takenInfo, setTakenInfo] = React.useState(null)
  const [offerNote, setOfferNote] = React.useState('')
  const [reason, setReason] = React.useState('doctor-away')
  const [cancelNote, setCancelNote] = React.useState('')
  const [dest, setDest] = React.useState('wallet')

  // One read when it opens: the check (money, block, deadline, channels, offer) and, for Suggest, the doctor's slots.
  React.useEffect(() => {
    if (!booking) return undefined
    let live = true
    postAction(URL_OFFER, { id: booking.id, check: true })
      .then((res) => {
        if (!live) return
        setCheck(res)
        setDest(cancelNow ? (res.offer?.refundDestination ?? 'wallet') : 'wallet')
        if (cancelNow || res.block) setChoice('cancel')
      })
      .catch(() => live && setCheck({ failed: true, money: { paidOnline: false }, channels: [] }))
    if (!cancelNow) {
      rescheduleSlots({ bookingId: booking.id, from: start, days: DAYS }).then((res) => live && setSlots(res ?? {}))
    }
    return () => {
      live = false
    }
  }, [booking, cancelNow, start])

  const earliest = check?.earliest ?? serverNow
  const isFree = React.useCallback(
    (d, s) => !s.booked && Date.parse(`${d}T${s.time}:00+03:00`) >= Date.parse(earliest) && !taken.has(`${d}T${s.time}:00+03:00`),
    [earliest, taken],
  )
  const freeDays = React.useMemo(
    () => (slots ? Object.keys(slots).sort().filter((d) => d >= today && !slots[d].closed && [...slots[d].morning, ...slots[d].evening].some((s) => isFree(d, s))) : []),
    [slots, today, isFree],
  )
  const noFree = Boolean(slots) && freeDays.length === 0
  const block = check?.block ?? null
  const suggestOff = block === 'soon' || noFree
  // Preselect once both reads are in: Suggest unless it can't be used.
  if (!cancelNow && check && slots && choice === null) setChoice(suggestOff ? 'cancel' : 'suggest')
  // Wait for the check too: its earliest (deadline) can push the first free day past today (review B1).
  if (slots && check && date === null && freeDays.length) setDate(freeDays[0])
  const ready = Boolean(check) && (cancelNow || (slots && choice))

  const reset = () => {
    setCheck(null)
    setSlots(null)
    setChoice(null)
    setDate(null)
    setPicks([])
    setTaken(new Set())
    setTakenInfo(null)
    setOfferNote('')
    setReason('doctor-away')
    setCancelNote('')
    setDest('wallet')
  }
  const close = (open) => {
    if (!open) reset()
    onOpenChange?.(open)
  }

  const money = check?.money ?? { paidOnline: false }
  const paid = Boolean(money.paidOnline)
  const tamara = money.method === 'tamara'
  const channels = check?.channels ?? []
  const channelText = f.channelList(channels)
  const suggest = !cancelNow && choice === 'suggest'
  const sorted = [...picks].sort()

  const toggle = (iso) => {
    setTakenInfo(null)
    setPicks((list) => (list.includes(iso) ? list.filter((x) => x !== iso) : list.length >= MAX_TIMES ? list : [...list, iso]))
  }

  const send = async () => {
    const body = { id: b.id, times: sorted.map((startsAt) => ({ startsAt })), note: offerNote.trim() || undefined, reason, refundDestination: paid ? dest : undefined }
    try {
      const res = await run('offer-times', body, { silent: true })
      toast(res, b)
      close(false)
    } catch (e) {
      if (e.code === 'slotTaken' && Array.isArray(e.data?.taken)) {
        const lost = e.data.taken.map((i) => sorted[i]).filter(Boolean)
        setTaken((s) => new Set([...s, ...lost]))
        setPicks((list) => list.filter((x) => !lost.includes(x)))
        setTakenInfo({ dayTime: f.dayTime(lost[0]), left: sorted.length - lost.length })
      } else {
        notify.error(errorText(e.code))
      }
    }
  }
  const confirmCancel = async () => {
    const res = await run('cancel', { id: b.id, reason, note: cancelNote.trim() || undefined, refundDestination: paid ? dest : undefined })
    if (res) {
      toast(res, b)
      close(false)
    }
  }

  // Header
  const minutes = check?.minutesToStart ?? 0
  const title = cancelNow ? tn('title', { first }) : t('title', { name: nameOf(p, locale) })
  const description = !b
    ? null
    : cancelNow
      ? tn('desc', { sex, when: f.whenLong(b.startsAt) })
      : block === 'soon'
        ? t('whenSoon', { sex, when: t('today', { time: f.time(b.startsAt) }), doctor, minutes })
        : t('when', { sex, when: f.whenLong(b.startsAt), doctor })

  // Reply-by: «يرد خلال 24 ساعة» when the deadline is on a later day, «يرد لين اليوم 12:00 م» when it is today.
  const deadline = check?.deadline
  const beforeStart = deadline && b ? Date.parse(deadline) === Date.parse(b.startsAt) - 2 * 3600 * 1000 : false
  const deadlineToday = deadline ? dayOf(deadline) === today : false

  const destination = (hint) => (
    <FieldSet data-tour="offer-destination" className="gap-1.5">
      <FieldLegend variant="label">{suggest ? t('ifDeclineLabel', { sex }) : t('destLabel')}</FieldLegend>
      <RadioGroup value={dest} onValueChange={setDest} className="grid gap-3 md:grid-cols-2" aria-label={suggest ? t('ifDeclineLabel', { sex }) : t('destLabel')}>
        <RadioCard data-tour="offer-destination-wallet" className="h-full" value="wallet" icon="empty-wallet" title={t('dest.wallet.title')} description={t('dest.wallet.desc', { sex })} />
        {tamara ? (
          <RadioCard data-tour="offer-destination-original" className="h-full" value="original" icon="card" title={t('dest.tamara.title')} description={t('dest.tamara.desc')} />
        ) : (
          <RadioCard data-tour="offer-destination-original" className="h-full" value="original" icon="card" title={t('dest.card.title', { method: f.method(money.method) })} description={t('dest.card.desc', { sex })} />
        )}
      </RadioGroup>
      {hint && <p className="type-caption text-muted-foreground">{hint}</p>}
    </FieldSet>
  )

  const paidHint = tamara
    ? t('tamaraHint', { sex, amount: f.money(money.amountHalalas), n: TAMARA_INSTALMENTS })
    : t('paidHint', { sex, amount: f.money(money.amountHalalas), method: f.method(money.method) })
  const arrives = dest === 'wallet' ? 'wallet' : tamara ? 'tamara' : 'card'

  const cancelPart = (
    <>
      <Field className="gap-1.5">
        <FieldLabel htmlFor={`${id}-reason`}>{t('reasonLabel')}</FieldLabel>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger data-tour="cancel-reason" id={`${id}-reason`} size={xl} className="w-full" aria-describedby={`${id}-reason-hint`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BOOKING_REASONS.map((k) => (
              <SelectItem key={k} value={k}>
                {tr(k)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldDescription id={`${id}-reason-hint`} className="type-caption">{t('reasonHint')}</FieldDescription>
      </Field>
      <Field className="gap-1.5">
        <FieldLabel htmlFor={`${id}-cnote`}>{t('noteLabel', { sex })}</FieldLabel>
        <Textarea data-tour="cancel-note" id={`${id}-cnote`} size={xl} value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} placeholder={t('notePlaceholder', { sex })} maxLength={300} rows={3} />
      </Field>
      {paid ? (
        <>
          {destination(cancelNow && check?.offer?.refundDestination ? tn('destHint', { dest: check.offer.refundDestination }) : null)}
          <dl className="flex flex-col gap-2 rounded-lg bg-muted px-4 py-3 type-body-sm">
            <SummaryRow label={t('summary.backToLabel', { first })} value={f.money(money.amountHalalas)} />
            <SummaryRow label={t('summary.arrivesLabel', { sex })} value={t(`summary.arrives.${arrives}`, { sex })} />
          </dl>
          <Line>{t('channelsCancel', { sex, channels: channelText })}</Line>
        </>
      ) : (
        <>
          <Alert variant="default">
            <AlertDescription className="text-foreground">{t('nothingPaid', { sex })}</AlertDescription>
          </Alert>
          <Line>{t('channelsCancelNone', { sex, channels: channelText })}</Line>
        </>
      )}
    </>
  )

  const suggestPart = (
    <>
      {takenInfo && (
        <Alert variant="destructive" live>
          <AlertTitle>{t('taken.title', { dayTime: takenInfo.dayTime })}</AlertTitle>
          <AlertDescription>{t('taken.body', { left: takenInfo.left, sex })}</AlertDescription>
        </Alert>
      )}
      <div className="flex flex-col gap-1.5">
        <span id={`${id}-pick`} className="type-label-sm text-foreground">
          {t('pickLabel')}
        </span>
        <OfferSlotPicker
          data-tour="offer-times"
          aria-labelledby={`${id}-pick`}
          title={doctor}
          slots={slots}
          start={start}
          date={date}
          onDateChange={setDate}
          picks={picks}
          onToggle={toggle}
          earliest={earliest}
          taken={taken}
          max={MAX_TIMES}
          summary={t('pickedSummary', { n: picks.length, max: MAX_TIMES, more: picks.length === MAX_TIMES ? 'yes' : 'no' })}
        />
      </div>
      {sorted.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="type-label-sm text-foreground">{t('chipsLabel', { sex })}</span>
          <div className="flex flex-wrap gap-2">
            {sorted.map((iso) => (
              <FilterChip key={iso} selected onRemove={() => toggle(iso)} removeLabel={t('removeChip', { time: f.whenShort(iso) })}>
                <bdi>{f.whenShort(iso)}</bdi>
              </FilterChip>
            ))}
          </div>
        </div>
      )}
      <Field data-tour="offer-note" className="gap-1.5">
        <FieldLabel htmlFor={`${id}-onote`}>{t('noteLabel', { sex })}</FieldLabel>
        <Textarea id={`${id}-onote`} size={xl} value={offerNote} onChange={(e) => setOfferNote(e.target.value)} placeholder={t('notePlaceholder', { sex })} maxLength={300} rows={3} />
      </Field>
      {deadline && (
        <Alert variant="info">
          <AlertTitle>{deadlineToday ? t('replyBy.titleBefore', { sex, deadline: f.whenRel(deadline, serverNow) }) : t('replyBy.title', { sex })}</AlertTitle>
          <AlertDescription>{deadlineToday ? t('replyBy.bodyBefore', { sex }) : t('replyBy.body', { sex, deadline: f.whenLong(deadline), before: beforeStart ? 'yes' : 'no' })}</AlertDescription>
        </Alert>
      )}
      {paid && destination(paidHint)}
      <Line>{t('channelsSuggest', { sex, channels: channelText, noEmail: channels.includes('email') ? 'no' : 'yes' })}</Line>
    </>
  )

  const suggestDesc = block === 'soon' ? t('suggest.tooLate', { sex }) : noFree ? t('suggest.noFree') : t('suggest.desc', { sex })
  const primary = suggest ? (
    <Button data-tour="offer-send" onClick={send} loading={pending} disabled={!ready || picks.length === 0}>
      {t('send')}
    </Button>
  ) : (
    <Button data-tour="cancel-confirm" variant="destructive" onClick={confirmCancel} loading={pending} disabled={!ready || Boolean(check?.failed)}>
      {cancelNow ? tn('confirm') : t('confirmCancel')}
    </Button>
  )

  return (
    <ResponsiveDialog mode={desktop ? 'desktop' : 'mobile'} open={Boolean(booking)} onOpenChange={close}>
      <ResponsiveDialogContent size="lg" data-tour="offer-dialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{ready ? description : '\u00a0'}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          {!ready ? (
            <div role="status" className="flex flex-col gap-4">
              <span className="sr-only">{t('loading')}</span>
              <Skeleton className="h-28 w-full rounded-lg" />
              <Skeleton className="h-72 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          ) : (
            <>
              {!cancelNow && (
                <FieldSet className="gap-1.5">
                  <FieldLegend variant="label">{t('whatLabel')}</FieldLegend>
                  <RadioGroup value={choice} onValueChange={setChoice} className="flex flex-col gap-3 rounded-lg border border-border px-4 py-3">
                    <div data-tour="offer-choice-suggest">
                      <ChoiceRow control="radio" value="suggest" disabled={suggestOff} label={t('suggest.title')} description={suggestDesc} />
                    </div>
                    <Separator />
                    <div data-tour="offer-choice-cancel">
                      <ChoiceRow control="radio" value="cancel" label={t('cancel.title')} description={t('cancel.desc', { sex })} />
                    </div>
                  </RadioGroup>
                </FieldSet>
              )}
              <div className="flex flex-col gap-4">{suggest ? suggestPart : cancelPart}</div>
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('back')}
            </Button>
          </ResponsiveDialogClose>
          {primary}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

