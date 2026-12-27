'use client'

// v1.3 «وش تبي تسوي بزيارة …؟» — visit Cancel with options (brief §7.4, file B section 2089:19424; replaces the
// Wave 4 CancelVisitAlert at every visit cancel entry: Visits row ⋯, Visit detail «ألغِ الزيارة»).
//   Suggest (AR 2091:20195 / EN 2098:20744): ranked options from POST home-care/offer-times { check: true } (≤ 4, best
//     first, the first 3 covered ones checked, max 3) as Choice Rows (Checkbox) + coverage Badge in a bordered group ·
//     note · deadline Alert · refund destination Radio Cards (paid online only) · channels line → «أرسل الاقتراح».
//     409 slotTaken → the time-taken variant (2091:20451): Destructive Alert, the row dimmed + «ما عاد متاح».
//   Cancel (2090:19869 wallet / 2090:20057 card / 2090:20204 nothing paid): reason Select «السبب» · note · destination
//     + summary box · channels + «… يرجعون متاحين» lines → Destructive «ألغِ الزيارة» (cancel-visit).
//   Too late (Noura on the way, 2090:20390) / < 2 h / plan session / no free time: Suggest disabled with its reason,
//     Cancel preselected.
//   mode="cancel-now" (2090:20553): a waiting visit — no Choice Rows, title «تلغي زيارة … الحين؟», destination preset
//     from the offer.
// 1440 Dialog lg (720); below 1024 (768 / 390 frames) a Bottom Sheet with stacked xl buttons, primary first.
// The note, the reason and the destination are kept when switching Suggest ↔ Cancel.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { useModuleAction } from '@/hooks/use-module-action'
import { useMediaQuery } from '@/hooks/use-media-query'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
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
import { CoverageBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { MAX_TIMES, VISIT_REASONS } from '@/lib/domain/time-offer'
import { sexOf, useOfferFormat } from './offer-format'

/** Dialog at ≥1024, Bottom Sheet below (Figma draws the 768 frames as sheets, brief §9.3). */
export function useOfferDialogMode() {
  return useMediaQuery('(min-width: 1024px)') ? 'desktop' : 'mobile'
}

/** Reset local state each time `open` turns on (keyed by the visit). */
function useOnOpen(open, key, reset) {
  const [last, setLast] = React.useState(null)
  const k = open ? key : null
  if (k !== last) {
    setLast(k)
    if (k) reset()
  }
}

/** A plain line with a leading 16 px icon (channels / free again / held lines). */
export function IconLine({ icon, children, className }) {
  return (
    <p className={cn('flex items-start gap-2 type-body-sm text-muted-foreground', className)}>
      <Icon name={icon} size={16} className="mt-1 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{children}</span>
    </p>
  )
}

/** The patient's toast for a cancel → [title, body]. key = 'wallet' | 'card' | 'tamara' | 'none' | 'tooLate'. */
export function useVisitToasts(today) {
  const t = useTranslations('homeCare.toasts.visitOffer')
  const f = useOfferFormat(today)
  const base = (visit) => {
    const prac = visit?.practitioner
    return { first: f.first(visit?.patient?.name), sex: sexOf(visit?.patient), pracFirst: prac ? f.first(prac.name) : '', vehicle: visit?.vehicleCode ?? '' }
  }
  const moneyKey = (money) => (!money?.amountHalalas ? 'none' : money.destination === 'wallet' ? 'wallet' : money.etaKey === 'tamara' ? 'tamara' : 'card')
  return {
    moneyKey,
    cancelled: (visit, money, { tooLate = false, method } = {}) => {
      const p = { ...base(visit), amount: f.money(money?.amountHalalas), method: f.method(method) }
      let key = moneyKey(money)
      if (key === 'none') key = !p.pracFirst ? 'noneNoPrac' : !p.vehicle ? 'noneNoVehicle' : 'none'
      else if (tooLate && key === 'wallet' && p.pracFirst) key = 'tooLate'
      return [t('cancelled.title', p), t(`cancelled.${key}`, p)]
    },
    sent: (visit, deadline) => {
      const p = { ...base(visit), deadline: f.deadline(deadline) }
      return [t('sent.title', p), t('sent.body', p)]
    },
    withdrawn: (visit) => {
      const p = { ...base(visit), when: f.when(visit.date, visit.time) }
      return [t('withdrawn.title'), t(p.pracFirst ? 'withdrawn.body' : 'withdrawn.bodyNoPrac', p)]
    },
    /** Demo answer (json from patient/answer-offer): accepted · declined · expired. */
    answered: (visit, json, { offer, practitioners = {}, method } = {}) => {
      const p = base(visit)
      if (json?.toast === 'accepted') {
        const v = json.visit ?? {}
        const prac = v.practitioner ?? practitioners[v.practitionerId] ?? null
        const q = { ...p, when: f.when(v.date, v.time), pracFirst: prac ? f.first(prac.name) : p.pracFirst }
        return [t('accepted.title', q), t('accepted.body', q)]
      }
      const how = json?.toast === 'expired' ? 'expired' : 'declined'
      const q = { ...p, amount: f.money(json?.money?.amountHalalas), method: f.method(method), deadline: f.deadline(offer?.deadline) }
      return [t(`${how}.title`, q), t(`${how}.${moneyKey(json?.money)}`, q)]
    },
  }
}

/**
 * <VisitCancelOptionsDialog visit open onOpenChange mode? today onDone? />
 * visit = a visitRow (Visits list) or visitDetail().visit: { id, date, time, status, serviceKey, serviceName, planId,
 * vehicleCode, patient{ name, sex }, practitioner{ name, sex } }. today = 'YYYY-MM-DD' (demo clock).
 */
export function VisitCancelOptionsDialog({ visit, open, onOpenChange, mode = 'choose', today, onDone }) {
  const t = useTranslations('homeCare.offers')
  const td = useTranslations('homeCare.offers.dialog')
  const f = useOfferFormat(today)
  const toasts = useVisitToasts(today)
  const dialogMode = useOfferDialogMode()
  const id = React.useId()
  const { run, check, pending, errorText } = useModuleAction('homeCare')
  const cancelNow = mode === 'cancel-now'

  const [data, setData] = React.useState(null) // check response | { error }
  const [choice, setChoice] = React.useState('suggest')
  const [picked, setPicked] = React.useState([]) // booleans per option
  const [taken, setTaken] = React.useState([]) // option indexes no longer free
  const [note, setNote] = React.useState('')
  const [reason, setReason] = React.useState('practitioner-away')
  const [dest, setDest] = React.useState('wallet')
  const [err, setErr] = React.useState(null) // 'pick' | 'reason' | 'dest'

  useOnOpen(open, visit?.id, () => {
    setData(null)
    setChoice(cancelNow ? 'cancel' : 'suggest')
    setPicked([])
    setTaken([])
    setNote('')
    setReason(visit?.timeOffer?.reason ?? 'practitioner-away')
    setDest(visit?.timeOffer?.refundDestination ?? 'wallet')
    setErr(null)
  })

  React.useEffect(() => {
    if (!open || !visit?.id) return
    let alive = true
    check('offer-times', { id: visit.id, check: true })
      .then((res) => {
        if (!alive) return
        setData(res)
        setPicked(res.checked ?? [])
        if (res.offer?.status === 'open') {
          if (res.offer.reason) setReason(res.offer.reason)
          if (res.offer.refundDestination) setDest(res.offer.refundDestination)
        }
        if (res.block || !(res.options ?? []).length) setChoice('cancel')
      })
      .catch((e) => alive && setData({ error: e.code ?? 'server' }))
    return () => {
      alive = false
    }
  }, [open, visit?.id, check])

  if (!visit) return null
  const sex = sexOf(visit.patient)
  const prac = visit.practitioner ?? null
  const pracFirst = prac ? f.first(prac.name) : ''
  const pracSex = sexOf(prac)
  const vehicle = visit.vehicleCode ?? null
  const loading = open && !data
  const block = data?.block ?? null
  const options = data?.options ?? []
  const money = data?.money ?? { paidOnline: false, amountHalalas: 0, method: null }
  const channels = data?.channels ?? []
  const practitioners = data?.practitioners ?? {}
  const noTimes = Boolean(data && !data.error && !block && !options.length)
  const suggestOff = cancelNow || Boolean(block) || noTimes || Boolean(data?.error)
  const isSuggest = !cancelNow && choice === 'suggest' && !suggestOff
  const nPicked = picked.filter((p, i) => p && !taken.includes(i)).length

  // Title line: «زيارته اليوم 2:30 م · سحب عينة دم · نواف الزهراني · HC-02» (on the way: «… في الطريق لها»).
  const whenP = { sex, pracSex, when: f.when(visit.date, visit.time), service: f.serviceInline(visit), practitioner: prac ? f.name(prac.name) : '', vehicle: vehicle ?? '' }
  const whenLine = block === 'live' && prac ? td('whenOnWay', whenP) : !prac ? td('whenNoPrac', whenP) : !vehicle ? td('whenNoVehicle', whenP) : td('when', whenP)
  const suggestDesc =
    block === 'live'
      ? td('suggest.tooLate', { sex, pracSex, pracFirst })
      : block === 'soon'
        ? td('suggest.tooLateSoon')
        : block === 'plan'
          ? td('suggest.plan')
          : noTimes
            ? td('suggest.noTimes')
            : td('suggest.desc', { sex })
  const cancelDesc = !prac ? td('cancel.descNone') : vehicle ? td('cancel.desc', { pracFirst }) : td('cancel.descNoVehicle', { pracFirst })

  const methodKey = money.method === 'tamara' ? 'tamara' : 'card'
  const cardTitle = money.method === 'tamara' ? td('dest.tamara.title') : money.method && money.method !== 'card' ? td('dest.card.title', { method: f.method(money.method) }) : td('dest.card.titlePlain')
  const cardDesc = money.method === 'tamara' ? td('dest.tamara.desc') : td('dest.card.desc', { sex })
  const deadlineIso = data?.deadline
  const deadline24 = deadlineIso && visit.date && Date.parse(deadlineIso) < Date.parse(`${visit.date}T${visit.time}:00+03:00`) - 2 * 3600 * 1000 - 60 * 1000

  const toggle = (i, on) => {
    // A 4th time stays tappable (Figma 2091:20195 draws it plain, not dimmed); checking it while 3 are picked says why.
    if (on && nPicked >= MAX_TIMES) return setErr('max')
    setErr(null)
    setPicked((cur) => {
      const next = [...cur]
      next[i] = on
      return next
    })
  }

  const send = async () => {
    const chosen = options.map((o, i) => ({ o, i })).filter(({ i }) => picked[i] && !taken.includes(i))
    if (!chosen.length) return setErr('pick')
    if (money.paidOnline && !dest) return setErr('dest')
    try {
      const res = await run(
        'offer-times',
        {
          id: visit.id,
          times: chosen.map(({ o }) => ({ date: o.date, time: o.time, practitionerId: o.practitionerId, vehicleCode: o.vehicleCode })),
          note: note.trim() || undefined,
          reason,
          refundDestination: money.paidOnline ? dest : undefined,
        },
        { silent: true },
      )
      const [title, body] = toasts.sent(visit, res.deadline ?? deadlineIso)
      notify.success(title, { description: body })
      onOpenChange?.(false)
      onDone?.(res)
    } catch (e) {
      if (e.code === 'slotTaken' && Array.isArray(e.data?.taken)) {
        const hit = e.data.taken.map((k) => chosen[k]?.i).filter((i) => i != null)
        setTaken((cur) => [...new Set([...cur, ...hit])])
        setPicked((cur) => cur.map((p, i) => (hit.includes(i) ? false : p)))
        return
      }
      notify.error(e.code === 'tooLate' ? (block ? suggestDesc : td('suggest.tooLateSoon')) : errorText(e.code))
    }
  }

  const cancel = async () => {
    if (!reason) return setErr('reason')
    if (money.paidOnline && !dest) return setErr('dest')
    const res = await run(
      'cancel-visit',
      { id: visit.id, reason, note: note.trim() || undefined, refundDestination: money.paidOnline ? dest : undefined },
      { success: (r) => toasts.cancelled(visit, r.money, { tooLate: block === 'live', method: money.method }) },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  const takenFirst = taken[0] != null ? options[taken[0]] : null
  const takenPrac = takenFirst ? practitioners[takenFirst.practitionerId] : null
  const heldLeft = options.filter((_, i) => picked[i] && !taken.includes(i)).length

  const destCards = (
    <RadioGroup
      value={dest}
      onValueChange={(v) => {
        setDest(v)
        setErr(null)
      }}
      aria-label={isSuggest ? td('ifDeclineLabel', { sex }) : td('destLabel')}
      data-tour="visit-offer-destination"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <RadioCard value="wallet" icon="empty-wallet" title={td('dest.wallet.title')} description={td('dest.wallet.desc', { sex })} className="h-full min-h-11" />
      <RadioCard value="original" icon="card" title={cardTitle} description={cardDesc} className="h-full min-h-11" />
    </RadioGroup>
  )

  const noteField = (
    <Field>
      <FieldLabel htmlFor={`${id}-note`}>{td('noteLabel')}</FieldLabel>
      <Textarea id={`${id}-note`} value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} placeholder={td('notePlaceholder', { sex })} className="h-24" />
    </Field>
  )

  return (
    <ResponsiveDialog mode={dialogMode} open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="lg" data-visit={visit.id}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{cancelNow ? t('cancelNow.title', { first: f.first(visit.patient?.name) }) : td('title', { name: f.name(visit.patient?.name) })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{cancelNow ? t('cancelNow.desc', { sex }) : whenLine}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          {!cancelNow && (
            <Field className="gap-1.5">
              <FieldLabel id={`${id}-what`}>{td('whatLabel')}</FieldLabel>
              <RadioGroup
                value={isSuggest ? 'suggest' : 'cancel'}
                onValueChange={(v) => {
                  setChoice(v)
                  setErr(null)
                }}
                aria-labelledby={`${id}-what`}
                className="gap-3 rounded-lg border border-border px-4 py-3"
              >
                <div data-tour="visit-offer-choice-suggest">
                  <ChoiceRow control="radio" value="suggest" label={td('suggest.title')} description={loading ? undefined : suggestDesc} disabled={loading || suggestOff} className="min-h-11" />
                </div>
                <Separator />
                <div data-tour="visit-offer-choice-cancel">
                  <ChoiceRow control="radio" value="cancel" label={td('cancel.title')} description={cancelDesc} className="min-h-11" />
                </div>
              </RadioGroup>
            </Field>
          )}

          {data?.error && (
            <Alert variant="destructive" live>
              <AlertTitle>{td('loadError')}</AlertTitle>
            </Alert>
          )}

          {loading && !cancelNow && (
            <div className="flex flex-col gap-3" aria-busy="true" aria-label={td('loading')}>
              <Skeleton className="h-5 w-32 rounded-md" />
              <Skeleton className="h-60 w-full rounded-lg" />
            </div>
          )}

          {isSuggest && (
            <>
              {taken.length > 0 && takenFirst && (
                <Alert variant="destructive" live>
                  <AlertTitle>{td('taken.title', { dayTime: `${f.weekday(takenFirst.date)} ${f.time(takenFirst.time)}` })}</AlertTitle>
                  <AlertDescription>
                    {heldLeft
                      ? td('taken.body', { pracFirst: f.first(takenPrac?.name), count: heldLeft, sex })
                      : td('taken.bodyNone', { pracFirst: f.first(takenPrac?.name) })}
                  </AlertDescription>
                </Alert>
              )}
              <Field className="gap-1.5" data-invalid={err === 'pick' || err === 'max' ? true : undefined}>
                <FieldLabel id={`${id}-pick`}>{td('pickLabel')}</FieldLabel>
                <div role="group" aria-labelledby={`${id}-pick`} data-tour="visit-offer-options" className="flex flex-col gap-3 rounded-lg border border-border px-4 py-3">
                  {options.map((o, i) => {
                    const isTaken = taken.includes(i)
                    const on = Boolean(picked[i]) && !isTaken
                    const p = practitioners[o.practitionerId]
                    return (
                      <React.Fragment key={`${o.date}-${o.time}-${o.vehicleCode}`}>
                        {i > 0 && <Separator />}
                        <div className="flex min-w-0 items-center gap-3" data-option={i} data-taken={isTaken || undefined}>
                          <ChoiceRow
                            label={<bdi>{td('optionTitle', { day: f.day(o.date), time: f.time(o.time) })}</bdi>}
                            description={
                              <bdi>{td('optionMeta', { practitioner: f.name(p?.name ?? ''), vehicle: o.vehicleCode, eta: f.time(o.eta) })}</bdi>
                            }
                            checked={on}
                            disabled={isTaken || pending}
                            onCheckedChange={(v) => toggle(i, v === true)}
                            className="min-h-11 flex-1"
                          />
                          {isTaken ? (
                            <Badge variant="destructive" tone="soft" className="shrink-0">
                              {td('takenBadge')}
                            </Badge>
                          ) : (
                            <CoverageBadge coverage={{ state: o.coverage, lateMin: o.lateMin }} className="shrink-0" />
                          )}
                        </div>
                      </React.Fragment>
                    )
                  })}
                </div>
                <p className="type-caption text-muted-foreground">
                  {visit.serviceKey && td.has(`kitOf.${visit.serviceKey}`) ? td('pickHint', { kit: td(`kitOf.${visit.serviceKey}`) }) : td('pickHintNoKit')}
                </p>
                {(err === 'pick' || err === 'max') && (
                  <span role="alert" className="type-caption text-destructive">
                    {td(err === 'pick' ? 'pickOne' : 'pickMax')}
                  </span>
                )}
              </Field>
              <p className="type-body-sm text-muted-foreground" aria-live="polite">
                {nPicked === MAX_TIMES ? td('pickedSummaryFull', { n: nPicked, max: MAX_TIMES }) : td('pickedSummary', { n: nPicked, max: MAX_TIMES })}
              </p>
              {noteField}
              {deadlineIso && (
                <Alert variant="info">
                  <AlertTitle>{td('deadline.title', { sex, deadline: f.deadline(deadlineIso) })}</AlertTitle>
                  <AlertDescription>{td(deadline24 ? 'deadline.body24' : 'deadline.body', { sex })}</AlertDescription>
                </Alert>
              )}
              {money.paidOnline && (
                <Field className="gap-1.5" data-invalid={err === 'dest' ? true : undefined}>
                  <FieldLabel>{td('ifDeclineLabel', { sex })}</FieldLabel>
                  {destCards}
                  <p className="type-caption text-muted-foreground">{td('paidHint', { sex, amount: f.money(money.amountHalalas), method: f.method(money.method) })}</p>
                </Field>
              )}
              <IconLine icon="sms">{td('channelsSuggest', { sex, channels: f.channels(channels) })}</IconLine>
            </>
          )}

          {!isSuggest && (data || cancelNow) && !data?.error && (
            <>
              <Field data-tour="visit-cancel-reason" className="gap-1.5" data-invalid={err === 'reason' ? true : undefined}>
                <FieldLabel htmlFor={`${id}-reason`}>{td('reasonLabel')}</FieldLabel>
                <ResponsiveSelect
                  id={`${id}-reason`}
                  title={td('reasonLabel')}
                  aria-label={td('reasonLabel')}
                  placeholder={td('reasonPlaceholder')}
                  value={reason}
                  onValueChange={(v) => {
                    setReason(v)
                    setErr(null)
                  }}
                  options={VISIT_REASONS.map((r) => ({ value: r, label: t(`reasons.${r}`) }))}
                  invalid={err === 'reason'}
                />
                <p className="type-caption text-muted-foreground">{td('reasonHint')}</p>
              </Field>
              {noteField}
              {loading ? (
                <Skeleton className="h-28 w-full rounded-xl" />
              ) : money.paidOnline ? (
                <>
                  <Field className="gap-1.5" data-invalid={err === 'dest' ? true : undefined}>
                    <FieldLabel>{td('destLabel')}</FieldLabel>
                    {destCards}
                  </Field>
                  <dl className="flex flex-col gap-2 rounded-lg bg-muted p-4" aria-live="polite">
                    <div className="flex items-center justify-between gap-4">
                      <dt className="type-body-sm text-muted-foreground">{td('summary.backTo', { first: f.first(visit.patient?.name) })}</dt>
                      <dd className="type-label-sm text-foreground tabular-nums">{f.money(money.amountHalalas)}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <dt className="type-body-sm text-muted-foreground">{td('summary.arrivesLabel')}</dt>
                      <dd className="text-end type-label-sm text-foreground">
                        {dest === 'wallet' ? td('summary.arrives.wallet', { sex }) : td(`summary.arrives.${methodKey}`, { sex, method: f.method(money.method) })}
                      </dd>
                    </div>
                  </dl>
                </>
              ) : (
                <p className="type-body-sm text-muted-foreground">{td('nothingPaid', { sex })}</p>
              )}
              {!loading && <IconLine icon="sms">{td(money.paidOnline ? 'channelsCancel' : 'channelsCancelNone', { sex, channels: f.channels(channels) })}</IconLine>}
              {prac && <IconLine icon="car">{vehicle ? td('freeAgain', { pracFirst, vehicle }) : td('freeAgainNoVehicle', { pracFirst })}</IconLine>}
            </>
          )}
          {err === 'dest' && (
            <span role="alert" className="type-caption text-destructive">
              {td('destRequired')}
            </span>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('back')}
            </Button>
          </ResponsiveDialogClose>
          {isSuggest ? (
            <Button data-tour="visit-offer-send" onClick={send} disabled={pending || loading || !nPicked} loading={pending}>
              {td('send')}
            </Button>
          ) : (
            <Button data-tour="visit-offer-cancel-confirm" variant="destructive" onClick={cancel} disabled={pending || loading || Boolean(data?.error)} loading={pending}>
              {td('confirmCancel')}
            </Button>
          )}
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
