'use client'

// Case page /bookings/cases/:id (WAVE2_MAP §2.7–2.8, §3.2, §4): draft 37:17795 / EN 41:20130 (768 37:18537 /
// 41:21015), empty plan 38:20388 / 41:24200, plan sent 37:19927 / 41:21673 (768 37:20418 / 41:22437).
// Paid is NOT drawn (map §3.2, §8.13): composed from the sent layout + «مدفوعة» badge, plan locked, the timeline's
// paid row and a «تفاصيل الدفع» card in place of «يبي يدفع هنا؟»; cash → fee 0 and commission «على فاتورتك الشهرية».
//
// Layout ≥1024: main column (notes, plan) + side 380 (earn, patient, send | timeline, pay | payment).
// <1024 (768 frames): one column; notes stacked; side cards as two equal-height rows (earn + patient, send + pay).
// Page actions (actions-only row): draft «احفظ مسودة» · «أرسل الخطة للمريض»; sent «عدّل الخطة» · «ذكّر المريض».
// Roles: case-plan (admin + doctor full; receptionist read-only here, can only open cases) · pay-at-clinic (admin,
// receptionist, accountant; doctor sees «ادفع في العيادة» disabled with the tooltip).
// Privacy: no patient phone / email on the case, only the shield note; channels come from the patient's mask.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { Link, usePathname } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { pick, formatTime } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { access } from '@/lib/domain/roles'
import { checkedChannels, planTotals } from '@/lib/domain/bookings'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Icon } from '@/components/icons'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { PageStack } from '@/components/portal/pages/module-page'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { CaseStatusBadge } from '@/components/portal/status-badge'
import { SendToPatient } from '@/components/portal/send-to-patient'
import { VisitTimeline } from '@/components/portal/visit-timeline'
import { PlanTable, lineState } from './plan-table'
import { EarningsCard } from './earnings-card'
import { AddServiceDialog } from './add-service-dialog'
import { RemoveServiceDialog } from './remove-service-dialog'
import { SendPlanDialog } from './send-plan-dialog'
import { Blocked } from './blocked'
import { firstName, joinChannels, riyalsText } from './case-format'
import { hijriDay } from '../requests/format'

const toLocal = (l) => ({ ...l, qtyText: String(l.qty), priceText: riyalsText(l.priceHalalas) })
// The demo clock is fixed, so updatedAt alone doesn't change between saves: key on the stored content too.
const caseKey = (c) =>
  JSON.stringify([c.status, c.version, c.updatedAt, c.timeline?.length ?? 0, c.paidAt ?? '', c.notes, c.channels, c.lines.map((l) => [l.id, l.qty, l.priceHalalas])])

/** c = caseById(); services = servicesFor(); receivers = cashReceiversFor() (names for the paid row); role. */
export function CaseView(props) {
  // Remount on every server change (save, send, edit, pay) so the local draft restarts from the stored case.
  return <CaseBody key={caseKey(props.c)} {...props} />
}

function CaseBody({ c, services, receivers = [], role }) {
  const t = useTranslations('bookings')
  const tc = useTranslations('common')
  const locale = useLocale()
  const top = useRouteTop({})
  const { run, pending } = useBookingAction()

  const canEdit = access(role, 'case-plan') === 'full'
  const canPay = access(role, 'pay-at-clinic') === 'full'
  const forbidden = tc('errors.forbidden')
  const draft = c.status === 'draft'
  const editable = draft && canEdit
  const patientName = pick(c.patient?.name, locale)

  // ── local draft
  const [notes, setNotes] = React.useState(() => ({ complaint: pick(c.notes?.complaint, locale), diagnosis: pick(c.notes?.diagnosis, locale) }))
  const [lines, setLines] = React.useState(() => c.lines.map(toLocal))
  const mask = c.patient?.channels ?? {}
  const sex = c.patient?.sex === 'f' ? 'f' : c.patient?.sex === 'm' ? 'm' : 'other'
  const [channels, setChannels] = React.useState(() => [...checkedChannels(c.channels), ...(c.channels?.print ? ['print'] : [])])
  const [addOpen, setAddOpen] = React.useState(false)
  const [removing, setRemoving] = React.useState(null)
  const [sendOpen, setSendOpen] = React.useState(false)

  const states = lines.map(lineState)
  const valid = states.every((s) => s.qtyOk && s.priceOk)
  const live = lines.map((l, i) => ({ ...l, qty: states[i].qty || 0, priceHalalas: Number.isNaN(states[i].price) ? 0 : states[i].price }))
  const paidCash = c.status === 'paid' && c.payment?.method === 'cash'
  const totals = draft ? planTotals(live, { channel: c.booking?.channel ?? 'nabdi', payment: 'online' }) : paidCash ? c.totals.clinic : c.totals.online
  const sendKeys = channels.filter((k) => k !== 'print')
  const empty = lines.length === 0

  // «انفتحت الحالة» after the Open-case dialog (it navigates here with ?opened=1; the case knows the patient name).
  const search = useSearchParams()
  const pathname = usePathname()
  const toasted = React.useRef(false)
  React.useEffect(() => {
    if (search.get('opened') !== '1' || toasted.current) return
    toasted.current = true
    notify.success(t('toasts.case.opened'), { description: t('toasts.case.openedBody', { name: patientName }) })
    window.history.replaceState(null, '', window.location.pathname)
  }, [search, pathname, t, patientName])

  // ── actions
  const body = (nextLines = live) => ({
    id: c.id,
    notes,
    lines: nextLines.map((l) => ({ id: l.id, serviceId: l.serviceId, qty: l.qty, priceHalalas: l.priceHalalas })),
    channels: { ...Object.fromEntries(['app', 'sms', 'whatsapp', 'email'].map((k) => [k, sendKeys.includes(k)])), print: channels.includes('print') },
  })

  const saveDraft = () =>
    run('case-save', body(), { success: [t('toasts.case.draftSaved'), t('toasts.case.draftSavedBody')] })

  const addService = async ({ service, qty, priceHalalas }) => {
    const next = [...live, { serviceId: service.id, qty, priceHalalas }]
    const res = await run('case-save', body(next), {
      success: [t('toasts.case.serviceAdded'), t('toasts.case.serviceAddedBody', { name: pick(service.name, locale), qty })],
    })
    return Boolean(res)
  }

  const removeService = (line) => {
    setRemoving(null)
    run('case-save', body(live.filter((l) => l.id !== line.id)), {
      success: [t('toasts.case.serviceRemoved'), t('toasts.case.serviceRemovedBody')],
      tone: 'info',
    })
  }

  const sendPlan = async () => {
    const saved = await run('case-save', body(), { refresh: false })
    if (!saved) return
    const res = await run('case-send', { id: c.id }, {
      success: c.version > 1
        ? [t('toasts.case.versionSent'), t('toasts.case.versionSentBody', { version: c.version, sex })]
        : [t('toasts.case.planSent'), t('toasts.case.planSentBody')],
    })
    if (res) {
      setSendOpen(false)
      if (channels.includes('print')) window.print()
    }
  }

  const remind = () =>
    run('case-remind', { id: c.id }, {
      tone: 'info',
      success: (res) => [t('toasts.case.reminded'), t('toasts.case.remindedBody', { channels: joinChannels(res.channels, locale) })],
    })

  const editPlan = () =>
    run('case-edit', { id: c.id }, {
      tone: 'info',
      success: (res) => [t('toasts.case.editing'), t('toasts.case.editingBody', { version: res.case.version })],
    })

  // ── page actions (actions-only row; <1024 only the primary, round)
  const reason = canEdit ? undefined : forbidden
  const actions =
    c.status === 'draft'
      ? {
          secondary: { label: t('case.actions.saveDraft'), onClick: saveDraft, disabled: pending || !valid, disabledReason: reason },
          primary: {
            label: t('case.actions.sendPlan'),
            icon: 'send-2',
            onClick: () => setSendOpen(true),
            disabled: pending || empty || !valid || sendKeys.length === 0,
            disabledReason: reason,
          },
        }
      : c.status === 'sent'
        ? {
            secondary: { label: t('case.actions.editPlan'), onClick: editPlan, disabled: pending, disabledReason: reason },
            primary: { label: t('case.actions.remind'), icon: 'notification', onClick: remind, disabled: pending, disabledReason: reason },
          }
        : null

  // ── cards
  const notesCard = (
    <Card className="gap-5">
      <h2 className="type-title text-foreground">{t('case.notes.title')}</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        {['complaint', 'diagnosis'].map((k) => (
          <Field key={k}>
            <FieldLabel htmlFor={`case-${k}`}>{t(`case.notes.${k}`)}</FieldLabel>
            <Textarea
              id={`case-${k}`}
              data-tour={k === 'complaint' ? 'case-complaint' : 'case-diagnosis'}
              value={notes[k]}
              disabled={!editable}
              maxLength={2000}
              onChange={(e) => setNotes((n) => ({ ...n, [k]: e.target.value }))}
              className="min-h-24"
            />
          </Field>
        ))}
      </div>
    </Card>
  )

  const addButton = (variant = 'outline', size = 'sm', icon = true) => (
    <Blocked reason={canEdit ? undefined : forbidden} label={t('plan.add')}>
      <Button data-tour="plan-add" variant={variant} size={size} onClick={() => setAddOpen(true)} disabled={!canEdit || pending} aria-hidden={canEdit ? undefined : true} tabIndex={canEdit ? undefined : -1}>
        {icon && <Icon name="add" />}
        {t('plan.add')}
      </Button>
    </Blocked>
  )

  const planCard = (
    <Card className="gap-4">
      <div className="flex flex-col gap-1">
        <div className="flex min-h-9 items-center justify-between gap-3">
          <h2 className="type-title text-foreground">{t('plan.title')}</h2>
          {draft && !empty && addButton()}
        </div>
        <p className="type-caption text-muted-foreground">
          {c.status === 'paid' ? t('plan.subPaid') : c.status === 'sent' ? t('plan.subLocked') : t('plan.sub')}
        </p>
      </div>
      {empty ? (
        <div className="rounded-lg border border-dashed border-border" data-slot="plan-empty" data-tour="plan-table">
          <Empty
            className="max-w-[420px] py-12"
            icon="clipboard-text"
            title={t('plan.empty.title')}
            description={t('plan.empty.body')}
            action={draft ? addButton('default', 'default', false) : null}
          />
        </div>
      ) : (
        <PlanTable
          lines={lines}
          editable={editable}
          onChangeLine={(id, patch) => setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)))}
          onRemove={(l) => setRemoving(l)}
          total={totals.gross}
          count={totals.count}
        />
      )}
    </Card>
  )

  const patientCard = (
    <Card className="h-full gap-4">
      <h2 className="type-title text-foreground">{t('case.patient.title')}</h2>
      <div className="flex items-center gap-3">
        <Avatar initials={pick(c.patient?.initials, locale)} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="type-label text-foreground">{patientName}</span>
          <span className="type-caption text-muted-foreground">
            {t('case.patient.meta', { age: c.patient?.age ?? '—', sex: t(`case.patient.${c.patient?.sex === 'f' ? 'f' : 'm'}`), file: c.patient?.fileNo ?? '—' })}
          </span>
        </div>
      </div>
      <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 type-caption text-muted-foreground">
        <Icon name="shield-tick" size={16} className="mt-0.5" />
        {t('case.patient.privacy')}
      </p>
    </Card>
  )

  const phone = (k) => (mask[k] ? { detail: t('case.send.hasPhone', { sex }) } : { disabledReason: t('case.send.noPhone', { sex }) })
  const sendRows = [
    { key: 'app', ...(mask.app ? { detail: t('case.send.app', { sex }) } : { disabledReason: t('case.send.noApp', { sex }) }) },
    { key: 'sms', ...phone('sms') },
    { key: 'whatsapp', ...phone('whatsapp') },
    { key: 'email', ...(mask.email ? { detail: t('case.send.hasEmail', { sex }) } : { disabledReason: t('case.send.noEmail', { sex }) }) },
    { key: 'print', detail: t('case.send.print', { sex }) },
  ].map((r) => (editable || r.disabledReason ? r : { ...r, disabledReason: r.detail }))

  const sendCard = (
    <SendToPatient
      title={t('case.send.title')}
      channels={sendRows}
      value={channels}
      onChange={setChannels}
      hideActions
      className="gap-5"
    />
  )

  const fmtTime = (iso) => formatTime(iso, locale)
  const receiverName = (id) => pick(receivers.find((r) => r.id === id)?.name, locale) || '—'
  const steps = c.timeline.map((e, i) => {
    const key = `${e.type}-${i}`
    if (e.type === 'sent')
      return {
        key,
        state: 'primary',
        title: e.version > 1 ? t('case.track.sentVersion', { version: e.version }) : t('case.track.sent'),
        sub: `${fmtTime(e.at)} · ${joinChannels(e.channels, locale)}`,
      }
    if (e.type === 'opened') return { key, state: 'primary', title: t('case.track.opened'), sub: fmtTime(e.at) }
    if (e.type === 'reminded') return { key, state: 'primary', title: t('case.track.reminded'), sub: `${fmtTime(e.at)} · ${joinChannels(e.channels, locale)}` }
    if (e.type === 'edited') return { key, state: 'muted', title: t('case.track.edited'), sub: t('case.track.editedSub', { time: fmtTime(e.at), version: e.version }) }
    if (e.type === 'paid') {
      const amount = formatMoney(e.amountHalalas ?? c.payment?.amountHalalas ?? totals.gross, locale, { inline: true })
      return e.method === 'cash'
        ? { key, state: 'done', title: t('case.track.paidCash'), sub: t('case.track.paidCashSub', { time: fmtTime(e.at), amount, name: receiverName(c.payment?.receivedBy) }) }
        : { key, state: 'done', title: t('case.track.paid'), sub: t('case.track.paidSub', { time: fmtTime(e.at), amount, method: t(`pay.methods.${e.method}`) }) }
    }
    return { key, state: 'muted', title: e.type, sub: fmtTime(e.at) }
  })
  if (c.status === 'sent') steps.push({ key: 'waiting', state: 'warning', title: t('case.track.waiting'), sub: t('case.track.autoRemind') })

  const trackCard = (
    <Card data-tour="case-track" className="h-full gap-5">
      <h2 className="type-title text-foreground">{t('case.track.title')}</h2>
      <VisitTimeline steps={steps} connector label={t('case.track.title')} />
    </Card>
  )

  const payReason = !canPay ? forbidden : empty ? t('errors.planEmpty') : undefined
  const payCard = (
    <Card className="h-full gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="type-title text-foreground">{t('case.payHere.title')}</h2>
        <p className="type-body-sm text-muted-foreground">{t('case.payHere.body')}</p>
      </div>
      <Blocked reason={payReason} label={t('case.payHere.button')} className="w-full">
        {payReason ? (
          <Button variant="outline" size="sm" className="w-full" disabled tabIndex={-1} aria-hidden="true">
            <Icon name="scan" />
            {t('case.payHere.button')}
          </Button>
        ) : (
          <Button data-tour="case-pay" variant="outline" size="sm" className="w-full" asChild>
            <Link href={`/bookings/cases/${c.id}/pay`}>
              <Icon name="scan" />
              {t('case.payHere.button')}
            </Link>
          </Button>
        )}
      </Blocked>
    </Card>
  )

  const p = c.payment
  const paymentCard = p && c.status === 'paid' && (
    <Card className="h-full gap-4">
      <h2 className="type-title text-foreground">{t('case.payment.title')}</h2>
      <dl className="flex flex-col gap-3">
        {[
          ['amount', <bdi key="a">{formatMoney(p.amountHalalas, locale)}</bdi>],
          ['method', t(`pay.methods.${p.method}`)],
          ['number', <bdi key="n" dir="ltr">{p.id}</bdi>],
          p.method === 'cash' && ['receivedBy', receiverName(p.receivedBy)],
          // Paid case 87:25519: «الأحد 4 رجب · 11:05 ص» / "Sun 4 Rajab · 11:05 AM".
          ['paidAt', <bdi key="t">{`${hijriDay(p.paidAt, locale)} · ${fmtTime(p.paidAt)}`}</bdi>],
        ]
          .filter(Boolean)
          .map(([k, v]) => (
            <div key={k} className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t(`case.payment.${k}`)}</dt>
              <dd className="text-end type-label tabular-nums text-foreground">{v}</dd>
            </div>
          ))}
      </dl>
    </Card>
  )

  return (
    <PageStack>
      {top && <PageCrumbs items={top.crumbs} />}
      <TabsRow actions={actions ?? undefined} />

      <div className="flex flex-wrap items-center gap-2" data-slot="case-status">
        <CaseStatusBadge status={c.status} />
        {c.consultationPaidVia === 'nabdi' && (
          <Badge variant="success" tone="soft">
            {t('case.consultPaid')}
          </Badge>
        )}
        <bdi dir="ltr" className="type-caption text-muted-foreground">
          {c.id}
        </bdi>
      </div>

      {/* Gaps 16 between the columns and the cards (paid case 87:25519, as the sent / draft frames). */}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-4">
        <div className="flex min-w-0 flex-col gap-6 lg:gap-4">
          {notesCard}
          {planCard}
        </div>
        <div className={cn('grid grid-cols-2 gap-6 max-md:grid-cols-1 lg:flex lg:flex-col lg:gap-4')}>
          <EarningsCard totals={totals} cash={paidCash} />
          {patientCard}
          {c.status === 'draft' ? sendCard : trackCard}
          {c.status === 'paid' ? paymentCard : payCard}
        </div>
      </div>

      <AddServiceDialog open={addOpen} onOpenChange={setAddOpen} services={services} onAdd={addService} pending={pending} />
      <RemoveServiceDialog
        line={removing}
        subtotal={removing ? lineState(removing).subtotal : 0}
        onOpenChange={(o) => !o && setRemoving(null)}
        onConfirm={removeService}
      />
      <SendPlanDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        name={firstName(patientName)}
        sex={sex}
        totals={totals}
        channels={sendKeys}
        onConfirm={sendPlan}
        pending={pending}
      />
    </PageStack>
  )
}
