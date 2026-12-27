'use client'

// Visit detail (AR 1440 2027:2910 / 768 2027:3486 · EN 2037:12389 / 2037:13155; map §2.3, §7.3–7.6).
// Compact top: crumbs «الرئيسية › الرعاية المنزلية › NB-HV-4821» + actions row «ألغِ الزيارة» (Outline) · «بدّل الممارس»
// (Default). Below lg (768, v1.1 #9): PageActions' round primary + the shared ⋯ «المزيد» holding «ألغِ الزيارة»
// (destructive; a blocked cancel shows its reason as a caption).
// Body 1440: main column (Map card «وين وصل» 280 + ETA row, Timeline card «مراحل الزيارة») | side 380 (Patient,
// Practitioner, Send tracking link). 768: one column in that order. A pending substitute request shows an Info Alert
// above the body (not drawn, map §7.3 builder copy). Role-only / status-blocked actions stay visible, disabled + tooltip.
// Privacy: no phone, address or e-mail of the patient anywhere (only channel availability).
// v1.2 (brief §7.6): «المركبة» card (vehicle-card.jsx) after the Timeline (1440) / after the Practitioner card (768:
// the two columns become `contents` below lg and the cards take an order); Send card Info «الرابط يوريها نوع المركبة
// ولوحتها…» (Q6) above «أرسل الرابط»; ?changeVehicle=1 (or the visit id) opens Change vehicle (notification deep link).
// v1.3 (brief §7.4–7.5): «ألغِ الزيارة» opens the Cancel-with-options dialog (VisitCancelOptionsDialog). A visit waiting for
// the patient (status awaiting-patient, open timeOffer) swaps the Map card for «الأوقات اللي اقترحتها» (WaitingOfferCard,
// B 2092:20070) with «ألغِ الحين» (dialog mode cancel-now) / «اسحب الاقتراح» (WithdrawOfferAlert) + the demo-only
// «جرّب رد المريض» controls; the page-top actions are hidden in that state (as drawn). Roles without the
// offer-time-visit flow (doctor, field, …) keep the Map card with the status badge only. A visit cancelled after the
// patient declined / didn't reply shows OfferOutcomeCard. Timeline: offer steps from the activity («اقترحنا عليه 3 أوقات
// ثانية · 4 رجب · 10:40 ص · سارة العتيبي», «بانتظار رد سعود · لين اليوم 12:30 م» current).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick, formatTime } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { SendToPatient } from '@/components/portal/send-to-patient'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { MapPlaceholder, PractitionerAvatar, VisitStatusBadge } from '@/components/portal/home-care/shared'
import { AssignDialog } from '@/components/portal/home-care/dispatch/assign-dialog'
import { MessageDialog, SubstituteDialog, useCallPractitioner, useSendTrackingLink } from './overlays'
import { VisitCancelOptionsDialog, useVisitToasts } from './cancel-options-dialog'
import { WithdrawOfferAlert } from './withdraw-offer-alert'
import { OfferOutcomeCard, WaitingOfferCard } from './offer-card'
import { useOfferFormat } from './offer-format'
import { OfferDemoControls } from '@/components/portal/offer-demo-controls'
import { notify } from '@/components/nabdi/notify'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'
import { useChannelList, useChannelRows, useNames } from './format'
import { VisitVehicleCard } from './vehicle-card'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { ChangeVehicleDialog } from '@/components/portal/home-care/vehicles/change-vehicle-dialog'

const sexOf = (x) => x?.sex ?? 'm'

/** Disabled with a reason (focusable wrapper carries the tooltip; brief §6g). */
function Blocked({ reason, label, className, children }) {
  return (
    <SimpleTooltip label={reason}>
      <span
        tabIndex={0}
        role="button"
        aria-disabled="true"
        aria-label={`${label}. ${reason}`}
        data-disabled-reason={reason}
        className={cn('inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring', className)}
      >
        {children}
      </span>
    </SimpleTooltip>
  )
}

function useReasonText(patientSex) {
  const tc = useTranslations('common.errors')
  const t = useTranslations('homeCare.detail.reasons')
  return {
    cancel: (r) => (r === 'role' ? tc('forbidden') : r === 'status' ? t('cancelStatus') : undefined),
    substitute: (r) =>
      r === 'role'
        ? tc('forbidden')
        : r === 'status'
          ? t('substituteStatus')
          : r === 'pending'
            ? t('substitutePending', { sex: patientSex })
            : undefined,
    sendLink: (r) => (r === 'role' ? tc('forbidden') : r === 'status' ? t('linkStatus') : undefined),
  }
}

/* ---------------- Page top ---------------- */

function VisitTop({ visit, reasons, onCancel, onSubstitute, onAssign, waiting = false }) {
  const top = useRouteTop({ crumbLabel: visit.id })
  const tv = useTranslations('homeCare.visits')
  const why = useReasonText(sexOf(visit.patient))
  if (!top) return null
  // v1.3: the waiting state has no page-top actions (B 2092:20070, "tabs row hidden"): the card carries them.
  if (waiting) return <PageCrumbs items={top.crumbs} />
  const base = top.actions ?? {}
  const secondary = base.secondary && {
    ...base.secondary,
    href: undefined,
    onClick: onCancel,
    disabledReason: why.cancel(reasons.cancel),
    variant: 'destructive', // ⋯ menu row only (the full button stays Outline)
  }
  // Awaiting visit + dispatch role (code-side addition): «وزّعها» opens the Assign dialog instead of «بدّل الممارس».
  const primary = onAssign
    ? { ...(base.primary ?? {}), href: undefined, label: tv('menu.assign'), icon: 'user-add', onClick: onAssign, disabled: false, disabledReason: null }
    : base.primary && {
        ...base.primary,
        href: undefined,
        onClick: onSubstitute,
        disabledReason: why.substitute(reasons.substitute),
      }
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <div data-slot="tabs-row" className="flex min-w-0 items-center justify-end gap-2">
        <PageActions actions={{ secondary, primary }} />
      </div>
    </>
  )
}

/* ---------------- Map ---------------- */

function MapCard({ detail }) {
  const t = useTranslations('homeCare.detail.map')
  const locale = useLocale()
  const { visit, map } = detail
  const sex = sexOf(visit.patient)
  const pins = map.pins.map((p) => ({
    ...p,
    label: p.kind === 'home' ? t('home', { sex }) : typeof p.label === 'object' && p.label ? pick(p.label, locale) : p.label,
  }))
  const eta = map.eta
  const stats = eta
    ? [
        eta.leftAt && {
          icon: 'timer-1',
          text: t('left', { time: formatTime(eta.leftAt, locale) }),
        },
        eta.km != null && {
          icon: 'routing-2',
          text: t('km', { km: String(eta.km) }),
        },
        eta.etaMin != null && {
          icon: 'clock',
          text: t('arrivesIn', { n: eta.etaMin }),
        },
      ].filter(Boolean)
    : undefined
  return (
    <Card className="gap-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="type-title text-foreground">{t('title')}</h2>
        <VisitStatusBadge row={visit} />
      </div>
      <MapPlaceholder pins={pins} height={280} stats={stats} />
      {!eta && <p className="type-caption text-muted-foreground">{t('noLive')}</p>}
    </Card>
  )
}

/* ---------------- Timeline ---------------- */

const OFFER_EVENTS = ['offer-sent', 'offer-accepted', 'offer-declined', 'offer-expired', 'offer-withdrawn']

/**
 * v1.3: the domain steps (timelineSteps) + the offer events of the activity, after «توزّعت» in time order. Waiting for
 * the patient: «بانتظار رد …» is the current step and the drive steps (left / on the way) drop out until there is a time
 * (B 2092:20070 draws requested · assigned · suggested · waiting · arrived · confirmed · done).
 */
function withOfferSteps(detail) {
  const { visit, timeline = [], offer } = detail
  const actors = offer?.actors ?? {}
  const activity = visit.activity ?? []
  const assignedBy = [...activity].reverse().find((a) => a.type === 'assigned')
  let steps = timeline.map((s) => (s.key === 'assigned' && assignedBy?.by && !s.auto ? { ...s, by: actors[assignedBy.by] ?? null } : s))
  const events = activity
    .filter((a) => OFFER_EVENTS.includes(a.type))
    .map((a, i) => ({ key: a.type, id: `${a.type}-${i}`, state: 'done', at: a.at, by: actors[a.by] ?? null, count: a.count, to: a.to, deadline: a.deadline }))
  const waiting = visit.status === 'awaiting-patient' && offer?.status === 'open'
  if (!events.length && !waiting) return steps
  if (waiting) {
    steps = steps.filter((s) => s.key !== 'left' && s.key !== 'on-the-way').map((s) => (s.state === 'current' ? { ...s, state: 'upcoming' } : s))
    events.push({ key: 'offer-waiting', id: 'offer-waiting', state: 'current', deadline: offer.deadline })
  }
  const at = steps.findIndex((s) => s.key === 'assigned')
  const cut = at >= 0 ? at + 1 : Math.min(1, steps.length)
  return [...steps.slice(0, cut), ...events, ...steps.slice(cut)]
}

function TimelineCard({ detail }) {
  const t = useTranslations('homeCare.detail.timeline')
  const locale = useLocale()
  const n = useNames()
  const fo = useOfferFormat(String(detail.now ?? '').slice(0, 10))
  const { visit } = detail
  const timeline = withOfferSteps(detail)
  const prac = visit.practitioner
  const sex = sexOf(visit.patient)
  const ps = sexOf(prac)
  const time = (iso) => (iso ? formatTime(iso, locale) : null)
  const dated = (iso) => (iso ? `${formatHijri(iso.slice(0, 10), locale, { year: false })} · ${time(iso)}` : null)
  const steps = timeline.map((s) => {
    let title
    let sub = null
    switch (s.key) {
      case 'booked':
        title = visit.source === 'portal' ? t('bookedPortal') : t('booked')
        sub = dated(s.at)
        break
      case 'assigned':
        title = prac && s.state !== 'current' ? t('assigned', { name: n.full(prac.name) }) : t('assignedPending')
        sub = s.at ? [dated(s.at), s.auto ? t('auto') : s.by ? n.full(s.by) : null].filter(Boolean).join(' · ') : null
        break
      // v1.3 offer steps (B 2092:20070 timeline; actor in the meta line).
      case 'offer-sent':
        title = t('offerSent', { sex, n: s.count ?? 0 })
        sub = [dated(s.at), s.by ? n.full(s.by) : null].filter(Boolean).join(' · ')
        break
      case 'offer-waiting':
        title = t('awaitingPatient', { first: n.first(detail.patient?.name ?? visit.patient?.name) })
        sub = t('until', { deadline: fo.deadlineLong(s.deadline) })
        break
      case 'offer-accepted':
        title = t('offerAccepted', { first: n.first(detail.patient?.name ?? visit.patient?.name), sex, when: s.to ? fo.when(s.to.date, s.to.time) : '' })
        sub = dated(s.at)
        break
      case 'offer-declined':
        title = t('offerDeclined', { first: n.first(detail.patient?.name ?? visit.patient?.name), sex })
        sub = dated(s.at)
        break
      case 'offer-expired':
        title = t('offerExpired', { first: n.first(detail.patient?.name ?? visit.patient?.name), sex, deadline: fo.deadline(s.deadline ?? s.at) })
        sub = dated(s.at)
        break
      case 'offer-withdrawn':
        title = t('offerWithdrawn')
        sub = [dated(s.at), s.by ? n.full(s.by) : null].filter(Boolean).join(' · ')
        break
      case 'left':
        title = t('left', { prac: ps, sex })
        sub = time(s.at)
        break
      case 'on-the-way':
        title = t('onTheWay')
        sub = s.etaAt ? t('eta', { time: time(s.etaAt) }) : null
        break
      case 'arrived':
        title = t('arrived', { prac: ps })
        sub = s.at ? `${time(s.at)} · ${t('byLocation')}` : t('byLocation')
        break
      case 'confirmed':
        title = t('confirmed', { sex })
        sub = s.at ? time(s.at) : t('codeHint')
        break
      case 'done':
        title = t('done', { prac: ps })
        sub = s.at ? `${time(s.at)} · ${t('settlement')}` : t('settlement')
        break
      case 'cancelled':
        title = t('cancelled')
        sub = time(s.at)
        break
      case 'not-home':
        title = t('notHome', { sex })
        sub = [time(s.at), s.timeLoggedMin != null ? t('timeLogged', { n: s.timeLoggedMin }) : null].filter(Boolean).join(' · ')
        break
      default:
        title = s.key
    }
    return { key: s.id ?? s.key, state: s.state, title, sub }
  })
  return (
    <Card data-tour="visit-timeline" className="gap-4 md:p-6">
      <h2 className="type-title text-foreground">{t('title')}</h2>
      <VisitTimeline steps={steps} label={t('title')} />
    </Card>
  )
}

/* ---------------- Side cards ---------------- */

function Row({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

function PatientCard({ detail }) {
  const t = useTranslations('homeCare')
  const tp = useTranslations('homeCare.detail.patient')
  const locale = useLocale()
  const { visit, patient, plan } = detail
  const sex = sexOf(patient)
  const amount = formatMoney(visit.priceHalalas, locale, { inline: true })
  const payment =
    visit.money?.status === 'refunded'
      ? tp('refunded', { sex, amount })
      : visit.payment === 'clinic'
        ? tp('payAtHome', { amount })
        : tp('paidNabdi', { amount })
  const note = visit.note ? pick(visit.note, locale) : null
  return (
    <Card className="gap-4 md:p-6">
      <h2 className="type-title text-foreground">{tp('title', { sex })}</h2>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar className="size-10 text-sm" aria-hidden="true">
          <AvatarFallback className="bg-primary/10 font-medium text-primary">{pick(patient?.initials, locale)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-label text-foreground">{pick(patient?.name, locale)}</span>
          {patient?.age != null && <span className="type-caption text-muted-foreground">{tp('meta', { sex, age: patient.age })}</span>}
        </div>
      </div>
      <dl className="flex flex-col gap-3">
        <Row label={tp('district')}>{pick(visit.district?.name ?? patient?.district?.name, locale)}</Row>
        <Row label={tp('service')}>{visit.serviceKey ? t(`services.${visit.serviceKey}`) : pick(visit.serviceName, locale)}</Row>
        <Row label={tp('payment')}>
          <span className="tabular-nums">{payment}</span>
        </Row>
        {plan && (
          <Row label={tp('plan')}>
            <Link
              href={`/home-care/plans/${plan.id}`}
              className="rounded-sm text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              {tp('planValue', {
                n: plan.sessionNo ?? '—',
                total: plan.total ?? '—',
              })}
            </Link>
          </Row>
        )}
      </dl>
      {note && (
        <Alert variant="warning">
          <AlertTitle>{tp('note', { sex, note })}</AlertTitle>
        </Alert>
      )}
      <p className="type-caption text-muted-foreground">{tp('privacy')}</p>
    </Card>
  )
}

function PractitionerCard({ detail, onMessage }) {
  const t = useTranslations('homeCare')
  const tp = useTranslations('homeCare.detail.practitioner')
  const tc = useTranslations('common.errors')
  const n = useNames()
  const { call, pending } = useCallPractitioner()
  const { visit, practitioner: prac, rights } = detail
  if (!prac) {
    return (
      <Card data-tour="visit-practitioner" className="gap-4 md:p-6">
        <h2 className="type-title text-foreground">{tp('title')}</h2>
        <p className="type-body-sm text-muted-foreground">{tp('none')}</p>
      </Card>
    )
  }
  const sex = sexOf(prac)
  const role = t(`profession.${prac.profession}`, { sex })
  const meta = prac.rating ? tp('meta', { role, sex, rating: Number(prac.rating.value).toFixed(1) }) : tp('metaNoRating', { role })
  const btn = (key, icon, label, onClick, ok) => {
    const b = (
      <Button
        key={key}
        data-tour={key === 'call' ? 'visit-call' : 'visit-message'}
        variant="outline"
        size="sm"
        onClick={ok ? onClick : undefined}
        disabled={!ok || (key === 'call' && pending)}
        tabIndex={ok ? undefined : -1}
        aria-hidden={ok ? undefined : 'true'}
      >
        <Icon name={icon} size={16} />
        {label}
      </Button>
    )
    return ok ? (
      b
    ) : (
      <Blocked key={key} reason={tc('forbidden')} label={label}>
        {b}
      </Blocked>
    )
  }
  return (
    <Card data-tour="visit-practitioner" className="gap-4 md:p-6">
      <h2 className="type-title text-foreground">{tp('title')}</h2>
      <div className="flex min-w-0 items-center gap-3">
        <PractitionerAvatar practitioner={prac} />
        <div className="flex min-w-0 flex-col">
          <span className="truncate type-label text-foreground">{n.full(prac.name)}</span>
          <span className="truncate type-caption text-muted-foreground">
            <bdi>{meta}</bdi>
          </span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {btn('call', 'call', tp('call', { sex }), () => call(visit), rights.call)}
        {btn('message', 'message', tp('message', { sex }), onMessage, rights.message)}
      </div>
    </Card>
  )
}

function SendLinkCard({ detail, className }) {
  const t = useTranslations('homeCare.detail.send')
  const { visit, patient, reasons } = detail
  const sex = sexOf(patient)
  const rows = useChannelRows(patient)
  const why = useReasonText(sex)
  const { send, pending } = useSendTrackingLink()
  const [picked, setPicked] = React.useState(() => rows.filter((c) => c.checked && !c.disabledReason).map((c) => c.key))
  const blocked = why.sendLink(reasons.sendLink)
  // v1.2 (Q6): with vehicle access the card carries the Info note above the button, so the shared block runs without its
  // own actions inside this card (same channels, same send).
  if (!detail.vehicle) {
    // Wave 7 tour anchor (tours 18, 19): SendToPatient takes no extra props, so a plain block wrapper carries it.
    return (
      <div data-tour="visit-sendlink" className={cn('min-w-0', className)}>
        <SendToPatient
          title={t('title', { sex })}
          description={t('desc', { sex })}
          channels={rows}
          sendLabel={t('submit')}
          layout="start"
          onSend={(keys) => send(visit, keys)}
          sendDisabledReason={blocked}
          className="h-auto"
        />
      </div>
    )
  }
  const label = t('submit')
  const btn = (
    <Button size="sm" onClick={() => send(visit, picked)} loading={pending} disabled={!picked.length || Boolean(blocked)} tabIndex={blocked ? -1 : undefined} aria-hidden={blocked ? 'true' : undefined}>
      <Icon name="send-2" />
      {label}
    </Button>
  )
  return (
    <Card data-tour="visit-sendlink" className={cn('min-w-0 gap-4 md:p-6', className)}>
      <SendToPatient
        title={t('title', { sex })}
        description={t('desc', { sex })}
        channels={rows}
        value={picked}
        onChange={setPicked}
        hideActions
        className="h-auto gap-4 border-0 bg-transparent p-0 shadow-none md:p-0"
      />
      <Alert>
        <AlertTitle>{t('vehicleNote', { sex })}</AlertTitle>
      </Alert>
      <div className="flex items-center justify-start">
        {blocked ? (
          <Blocked reason={blocked} label={label}>
            {btn}
          </Blocked>
        ) : (
          btn
        )}
      </div>
    </Card>
  )
}

function PendingAlert({ detail }) {
  const t = useTranslations('homeCare.detail.pending')
  const locale = useLocale()
  const n = useNames()
  const list = useChannelList()
  const sub = detail.visit.substitution
  if (sub?.status !== 'pending') return null
  return (
    <Alert data-tour="visit-pending" variant="info" live>
      <AlertTitle>
        {t('title', {
          sex: sexOf(detail.patient),
          name: n.full(sub.toPractitioner?.name),
        })}
      </AlertTitle>
      <AlertDescription>
        {t('body', {
          time: formatTime(sub.requestedAt, locale),
          channels: list(sub.channels),
        })}
      </AlertDescription>
    </Alert>
  )
}

/**
 * A substitute request that ended without a change (server B1): `withdrawn` (the original reached the patient / the visit
 * closed) or `expired` (the patient's yes came after the visit started, or the substitute was no longer free). Not shown
 * on a cancelled visit (the cancel says it all).
 */
function SubstituteEndedAlert({ detail }) {
  const t = useTranslations('homeCare.detail.substituteEnded')
  const n = useNames()
  const sub = detail.visit.substitution
  if (!sub || !['withdrawn', 'expired'].includes(sub.status) || detail.visit.status === 'cancelled') return null
  const sex = sexOf(detail.patient)
  const name = n.full(detail.visit.practitioner?.name)
  const subName = n.full(sub.toPractitioner?.name)
  const key = sub.status === 'withdrawn' ? 'withdrawn' : sub.expiredReason === 'unavailable' ? 'unavailable' : 'started'
  return (
    <Alert variant="default">
      <AlertTitle>{t(`${key}.title`, { sex, sub: subName, subSex: sexOf(sub.toPractitioner) })}</AlertTitle>
      <AlertDescription>{t(`${key}.body`, { sex, name })}</AlertDescription>
    </Alert>
  )
}

/* ---------------- View ---------------- */

export function VisitDetailView({ detail }) {
  const search = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const canChangeVehicle = Boolean(detail.vehicle && detail.rights?.changeVehicle)
  // ?changeVehicle (notification «غيّر المركبة») opens the dialog once on load.
  const [open, setOpen] = React.useState(() => (canChangeVehicle && search?.get('changeVehicle') ? 'vehicle' : null)) // 'cancel' | 'substitute' | 'message' | 'vehicle' | 'assign'
  const visit = {
    ...detail.visit,
    patient: detail.patient ?? detail.visit.patient,
  }
  const set = (k) => (o) => setOpen(o ? k : null)
  // v1.3 offer state + roles (Suggest / Cancel / Withdraw: admin + coordinator; others see the badge only).
  const { role } = usePageContext()
  const canOffer = allowed(role, { flow: 'offer-time-visit' })
  const today = String(detail.now ?? '').slice(0, 10)
  const offer = detail.offer?.id ? detail.offer : null
  const waiting = visit.status === 'awaiting-patient' && offer?.status === 'open'
  const outcome = visit.status === 'cancelled' && ['declined', 'expired'].includes(offer?.status)
  const toasts = useVisitToasts(today)
  const fo = useOfferFormat(today)
  const practitioners = Object.fromEntries((offer?.times ?? []).map((o) => [o.practitionerId, o.practitioner]))
  const onAnswered = (json) => {
    const [title, body] = toasts.answered(visit, json, { offer, practitioners, method: offer?.money?.method })
    notify[json?.toast === 'accepted' ? 'success' : 'info'](title, { description: body })
  }
  const mainCard = waiting && canOffer ? (
    <WaitingOfferCard visit={visit} offer={offer} now={detail.now} today={today} canAct={canOffer} onCancelNow={() => setOpen('cancel')} onWithdraw={() => setOpen('withdraw')}>
      <OfferDemoControls
        offerId={offer.id}
        sex={visit.patient?.sex === 'f' ? 'f' : 'm'}
        times={offer.times.map((o) => ({ label: `${fo.day(o.date)} · ${fo.time(o.time)}` }))}
        onAnswered={onAnswered}
      />
    </WaitingOfferCard>
  ) : outcome ? (
    <OfferOutcomeCard visit={visit} offer={offer} today={today} />
  ) : (
    <MapCard detail={detail} />
  )
  const closeVehicle = (o) => {
    setOpen(o ? 'vehicle' : null)
    if (!o && search?.get('changeVehicle')) router.replace(pathname, { scroll: false })
  }
  return (
    <>
      <VisitTop visit={visit} waiting={waiting} reasons={detail.reasons} onCancel={() => setOpen('cancel')} onSubstitute={() => setOpen('substitute')} onAssign={detail.assign ? () => setOpen('assign') : undefined} />
      <PendingAlert detail={detail} />
      <SubstituteEndedAlert detail={detail} />
      {/* Below lg both columns become `contents`: Map · Timeline · Patient · Practitioner · Vehicle · Send (Figma 2027:3486). */}
      <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start">
        <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-4">
          <div className="min-w-0 max-lg:order-1">
            {mainCard}
          </div>
          <div className="min-w-0 max-lg:order-2">
            <TimelineCard detail={detail} />
          </div>
          {detail.vehicle && (
            <VisitVehicleCard vehicle={detail.vehicle} serviceKey={detail.visit.serviceKey} canChange={canChangeVehicle} onChange={() => setOpen('vehicle')} className="min-w-0 gap-4 max-lg:order-5 md:p-6" />
          )}
        </div>
        <div className="contents lg:flex lg:w-[380px] lg:min-w-0 lg:shrink-0 lg:flex-col lg:gap-4">
          <div className="min-w-0 max-lg:order-3">
            <PatientCard detail={detail} />
          </div>
          <div className="min-w-0 max-lg:order-4">
            <PractitionerCard detail={detail} onMessage={() => setOpen('message')} />
          </div>
          <SendLinkCard detail={detail} className="max-lg:order-6" />
        </div>
      </div>
      <SubstituteDialog visit={visit} open={open === 'substitute'} onOpenChange={set('substitute')} />
      <VisitCancelOptionsDialog visit={visit} today={today} open={open === 'cancel'} mode={waiting ? 'cancel-now' : 'choose'} onOpenChange={(o) => !o && setOpen(null)} />
      {waiting && <WithdrawOfferAlert visit={visit} today={today} open={open === 'withdraw'} onOpenChange={set('withdraw')} />}
      {detail.assign && <AssignDialog key={detail.assign.id} row={detail.assign} open={open === 'assign'} onClose={() => setOpen(null)} />}
      <MessageDialog visit={visit} open={open === 'message'} onOpenChange={set('message')} />
      {canChangeVehicle && (
        <ChangeVehicleDialog
          visit={{ id: visit.id, time: visit.time, patient: visit.patient, serviceName: visit.serviceName, serviceKey: visit.serviceKey }}
          open={open === 'vehicle'}
          onOpenChange={closeVehicle}
        />
      )}
    </>
  )
}

/* ---------------- Loading ---------------- */

export function VisitDetailSkeleton() {
  const block = (h) => <Skeleton className={cn('w-full rounded-xl', h)} />
  return (
    <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-start" aria-busy="true">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {block('h-[408px]')}
        {block('h-[470px]')}
      </div>
      <div className="flex w-full flex-col gap-4 lg:w-[380px] lg:shrink-0">
        {block('h-[340px]')}
        {block('h-[180px]')}
        {block('h-[400px]')}
      </div>
    </div>
  )
}
