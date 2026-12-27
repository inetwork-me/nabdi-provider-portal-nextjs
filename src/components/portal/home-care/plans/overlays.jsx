'use client'

// Care plans overlays (WAVE4_MAP §3) behind one provider, so the page tops, the cards and the detail page open the same
// sheet / dialogs:
//   openNew()               Sheet «خطة رعاية جديدة» (AR 2033:4807 / EN 2037:17894)
//   openEdit(detail)        Sheet «عدّل الخطة» (AR 2035:5307 / EN 2037:18293): patient read-only (disabled Select),
//                           sessions can't go below the locked ones (done / in session / missed; caption under the field)
//   openAddSession(detail)  Dialog «أضف جلسة» (AR 2031:4824 / EN 2037:17554): Date Field (Hijri first) · Time · Practitioner
//   openPause(detail)       Alert «توقّف الخطة؟» (AR 2031:5031 / EN 2037:17653), primary (not destructive)
//   resume(detail)          «رجّع الخطة» (not drawn): no confirm, toast «رجعت الخطة»
// Toasts as drawn (plan / session / paused, all success) + resumed (builder copy, base homeCare.toasts).
// Errors: plan-specific keys (wrongStatus, unavailable { reason } with the practitioner's name, doneLocked { min }) are
// worded here; the rest fall back to homeCare.errors / common.errors (useModuleAction.errorText).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { pick } from '@/lib/format'
import { addDays } from '@/lib/dates'
import { formatAmount } from '@/lib/money'
import { FREQUENCIES, PLAN_TYPE_BY_ID, SESSIONS_RANGE } from '@/lib/domain/homecare'
import { useModuleAction } from '@/hooks/use-module-action'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { DateField } from '@/components/nabdi/date-field'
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
import { parseRiyals, splitGoals, usePlanFormat } from './format'

const Ctx = React.createContext(null)
const NOOP = { openNew() {}, openEdit() {}, openAddSession() {}, openPause() {}, resume() {}, canCreate: true }

/** Openers + rights. Outside the provider (loading fallbacks) the openers are no-ops. */
export function usePlans() {
  return React.useContext(Ctx) ?? NOOP
}

/** Why a practitioner can't deliver a plan type (licence / paused / service) or null. */
function blockOf(prac, serviceId) {
  if (!prac) return 'notFound'
  if (prac.licence !== 'verified') return 'licence'
  if (prac.paused) return 'paused'
  if (serviceId && !(prac.serviceIds ?? []).includes(serviceId)) return 'service'
  return null
}

/** run() with the plan-specific error wording. */
function usePlanRun() {
  const { run, pending, errorText } = useModuleAction('homeCare')
  const router = useRouter()
  const locale = useLocale()
  const te = useTranslations('homeCare.plans.errors')
  const tr = useTranslations('homeCare.reason')
  const th = useTranslations('homeCare.errors')
  const exec = React.useCallback(
    async (name, body, { success, pracs = [] } = {}) => {
      try {
        return await run(name, body, { success, silent: true })
      } catch (e) {
        const d = e.data ?? {}
        let msg
        if (e.code === 'wrongStatus') msg = te('wrongStatus')
        else if (e.code === 'notFound') msg = te('notFound')
        else if (e.code === 'doneLocked') msg = th('doneLocked', { min: d.min ?? 0 })
        else if (e.code === 'unavailable' && d.reason && tr.has(d.reason)) {
          const p = pracs.find((x) => x.id === (d.practitionerId ?? body.practitionerId))
          msg = te('unavailable', { name: pick(p?.name, locale), reason: tr(d.reason, { sex: p?.sex ?? 'm' }) })
        } else msg = errorText(e.code)
        notify.error(msg)
        router.refresh()
        return null
      }
    },
    [run, router, locale, te, tr, th, errorText],
  )
  return { exec, pending }
}

/**
 * options: formOptions(s) → { today, practitioners, patients, planTypes, frequencies, times }.
 * canCreate: plansFor().canCreate (care-plans write).
 */
export function PlansProvider({ options, canCreate = true, children }) {
  const [state, setState] = React.useState(null) // { kind, detail }
  const close = React.useCallback(() => setState(null), [])
  const { exec } = usePlanRun()
  const t = useTranslations('homeCare.toasts')

  const value = React.useMemo(
    () => ({
      openNew: () => setState({ kind: 'new' }),
      openEdit: (detail) => setState({ kind: 'edit', detail }),
      openAddSession: (detail) => setState({ kind: 'session', detail }),
      openPause: (detail) => setState({ kind: 'pause', detail }),
      resume: (detail) => exec('resume-plan', { id: detail.plan.id }, { success: [t('resumed'), t('resumedDesc')] }),
      canCreate,
    }),
    [exec, t, canCreate],
  )

  const s = state ?? {}
  return (
    <Ctx.Provider value={value}>
      {children}
      <PlanSheet open={s.kind === 'new' || s.kind === 'edit'} mode={s.kind === 'edit' ? 'edit' : 'new'} detail={s.detail} options={options} onClose={close} />
      <AddSessionDialog open={s.kind === 'session'} detail={s.detail} options={options} onClose={close} />
      <PauseAlert open={s.kind === 'pause'} detail={s.detail} onClose={close} />
    </Ctx.Provider>
  )
}

function FieldErr({ id, children }) {
  return (
    <span id={id} role="alert" className="type-caption text-destructive">
      {children}
    </span>
  )
}

/* ---------------- New / Edit plan sheet ---------------- */

const amountText = (h) => formatAmount(h).replace(/,/g, '')

function initialForm(mode, detail, options, locale) {
  if (mode === 'edit' && detail) {
    const p = detail.plan
    return {
      patientId: detail.patient?.id ?? '',
      type: p.type ?? '',
      sessions: String(p.sessionsTotal ?? detail.stats?.count ?? ''),
      frequency: p.frequency,
      practitionerId: p.practitioner?.id ?? '',
      startDate: p.startDate,
      price: amountText(p.priceHalalas ?? 0),
      goals: (p.goals ?? []).map((g) => pick(g.name, locale)).join(' · '),
    }
  }
  return {
    patientId: '',
    type: '',
    sessions: '',
    frequency: 'twice-week',
    practitionerId: '',
    startDate: options?.today ? addDays(options.today, 1) : '',
    price: '',
    goals: '',
  }
}

function PlanSheet({ open, mode, detail, options, onClose }) {
  const t = useTranslations('homeCare')
  const ts = useTranslations('homeCare.plans.sheet')
  const tr = useTranslations('homeCare.reason')
  const locale = useLocale()
  const f = usePlanFormat(options?.today)
  const id = React.useId()
  const { exec, pending } = usePlanRun()
  const pracs = React.useMemo(() => options?.practitioners ?? [], [options])
  const patients = React.useMemo(() => options?.patients ?? [], [options])
  const today = options?.today ?? ''
  const [form, setForm] = React.useState(() => initialForm(mode, detail, options, locale))
  const [errors, setErrors] = React.useState({})

  // Reset whenever the sheet opens (new prefill per opener).
  const key = open ? `${mode}:${detail?.plan?.id ?? ''}:${detail?.plan?.updatedAt ?? ''}` : null
  const [lastKey, setLastKey] = React.useState(null)
  if (key !== lastKey) {
    setLastKey(key)
    if (open) {
      setForm(initialForm(mode, detail, options, locale))
      setErrors({})
    }
  }

  const edit = mode === 'edit'
  const locked = edit ? (detail?.sessions ?? []).filter((x) => ['done', 'in-session', 'missed'].includes(x.status)).length : 0
  const min = Math.max(SESSIONS_RANGE.min, locked)
  const type = PLAN_TYPE_BY_ID[form.type]
  const set = (patch) => {
    setForm((x) => ({ ...x, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const onType = (v) => {
    const svc = PLAN_TYPE_BY_ID[v]?.serviceId
    const cur = pracs.find((p) => p.id === form.practitionerId)
    // The chosen practitioner can't deliver the new type → pick the first one who can.
    const keep = cur && !blockOf(cur, svc)
    set({ type: v, ...(keep ? {} : { practitionerId: pracs.find((p) => !blockOf(p, svc))?.id ?? '' }) })
  }

  const count = Number(form.sessions)
  const countOk = /^\d+$/.test(form.sessions.trim()) && count >= SESSIONS_RANGE.min && count <= SESSIONS_RANGE.max
  const priceHalalas = parseRiyals(form.price)
  const priceOk = !Number.isNaN(priceHalalas) && priceHalalas >= 100
  const startChanged = !edit || form.startDate !== detail?.plan?.startDate

  const submit = async () => {
    const errs = {}
    if (!form.patientId) errs.patientId = ts('errors.patient')
    if (!form.type) errs.type = ts('errors.type')
    if (!countOk) errs.sessions = ts('errors.sessions')
    else if (count < min) errs.sessions = ts('errors.sessionsMin', { min })
    if (!form.practitionerId) errs.practitionerId = ts('errors.practitioner')
    if (!form.startDate || (startChanged && form.startDate < today)) errs.startDate = ts('errors.starts')
    if (!priceOk) errs.price = ts('errors.price')
    const names = splitGoals(form.goals)
    if (names.some((n) => n.length < 2) || names.length > 10) errs.goals = ts('errors.goals')
    setErrors(errs)
    if (Object.keys(errs).length) return
    // Edit: an unchanged goal goes back as its stored { ar, en } name, so its progress (now / ratio) is kept.
    const prev = edit ? (detail?.plan?.goals ?? []) : []
    const goals = names.map((n) => prev.find((g) => pick(g.name, locale) === n)?.name ?? n)
    const body = { type: form.type, sessionsTotal: count, frequency: form.frequency, practitionerId: form.practitionerId, startDate: form.startDate, priceHalalas, goals }
    const patient = patients.find((p) => p.id === form.patientId) ?? detail?.patient
    const success = [t('toasts.plan'), t('toasts.planDesc', { sex: patient?.sex ?? 'm' })]
    const res = edit ? await exec('edit-plan', { id: detail.plan.id, ...body }, { success, pracs }) : await exec('new-plan', { patientId: form.patientId, ...body }, { success, pracs })
    if (res) onClose()
  }

  const patientOptions = React.useMemo(() => {
    const list = patients.map((p) => ({ value: p.id, label: pick(p.name, locale) }))
    // Edit: the plan's patient is always listed (read-only Select).
    if (detail?.patient && !list.some((x) => x.value === detail.patient.id)) list.unshift({ value: detail.patient.id, label: pick(detail.patient.name, locale) })
    return list
  }, [patients, detail, locale])
  const pracOptions = pracs.map((p) => {
    const why = blockOf(p, type?.serviceId)
    const name = pick(p.name, locale)
    return { value: p.id, label: why && tr.has(why) ? ts('practitionerOff', { name, reason: tr(why, { sex: p.sex ?? 'm' }) }) : name, disabled: Boolean(why) && p.id !== form.practitionerId }
  })

  const err = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${id}-${k}-err` } : {})
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? ts('editTitle') : ts('newTitle')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{edit ? ts('editDesc') : ts('newDesc')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="plan-patient" data-invalid={errors.patientId ? true : undefined}>
            <FieldLabel htmlFor={`${id}-patient`}>{ts('patient')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-patient`}
              title={ts('patient')}
              aria-label={ts('patient')}
              placeholder={ts('patientPlaceholder')}
              value={form.patientId}
              onValueChange={(v) => set({ patientId: v })}
              options={patientOptions}
              disabled={edit}
              invalid={Boolean(errors.patientId)}
            />
            {errors.patientId && <FieldErr id={`${id}-patientId-err`}>{errors.patientId}</FieldErr>}
          </Field>
          <Field data-tour="plan-type" data-invalid={errors.type ? true : undefined}>
            <FieldLabel htmlFor={`${id}-type`}>{ts('type')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-type`}
              title={ts('type')}
              aria-label={ts('type')}
              placeholder={ts('typePlaceholder')}
              value={form.type}
              onValueChange={onType}
              options={(options?.planTypes ?? []).map((x) => ({ value: x.id, label: t(`planType.${x.id}`) }))}
              invalid={Boolean(errors.type)}
            />
            {errors.type && <FieldErr id={`${id}-type-err`}>{errors.type}</FieldErr>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-tour="plan-sessions-count" className="min-w-0" data-invalid={errors.sessions ? true : undefined}>
              <FieldLabel htmlFor={`${id}-sessions`}>{ts('sessions')}</FieldLabel>
              <Input
                id={`${id}-sessions`}
                inputMode="numeric"
                autoComplete="off"
                maxLength={2}
                className="tabular-nums"
                value={form.sessions}
                onChange={(e) => set({ sessions: e.target.value.replace(/[^\d]/g, '') })}
                {...err('sessions')}
              />
              {errors.sessions ? (
                <FieldErr id={`${id}-sessions-err`}>{errors.sessions}</FieldErr>
              ) : (
                locked > 0 && <span className="type-caption text-muted-foreground">{ts('locked', { n: locked })}</span>
              )}
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-freq`}>{ts('frequency')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-freq`}
                title={ts('frequency')}
                aria-label={ts('frequency')}
                value={form.frequency}
                onValueChange={(v) => set({ frequency: v })}
                options={(options?.frequencies ?? FREQUENCIES).map((x) => ({ value: x, label: t(`frequency.${x}`) }))}
              />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field data-tour="plan-practitioner" className="min-w-0" data-invalid={errors.practitionerId ? true : undefined}>
              <FieldLabel htmlFor={`${id}-prac`}>{ts('practitioner')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-prac`}
                title={ts('practitioner')}
                aria-label={ts('practitioner')}
                placeholder={ts('practitionerPlaceholder')}
                value={form.practitionerId}
                onValueChange={(v) => set({ practitionerId: v })}
                options={pracOptions}
                invalid={Boolean(errors.practitionerId)}
              />
              {errors.practitionerId && <FieldErr id={`${id}-practitionerId-err`}>{errors.practitionerId}</FieldErr>}
            </Field>
            <Field data-tour="plan-start" className="min-w-0" data-invalid={errors.startDate ? true : undefined}>
              <FieldLabel htmlFor={`${id}-start`}>{ts('starts')}</FieldLabel>
              <DateField
                id={`${id}-start`}
                aria-label={ts('starts')}
                value={form.startDate || undefined}
                onChange={(v) => set({ startDate: v })}
                today={today || undefined}
                minDate={today || undefined}
                invalid={Boolean(errors.startDate)}
              />
              {errors.startDate && <FieldErr id={`${id}-startDate-err`}>{errors.startDate}</FieldErr>}
            </Field>
          </div>
          <Field data-tour="plan-price" data-invalid={errors.price ? true : undefined}>
            <FieldLabel htmlFor={`${id}-price`}>{ts('price')}</FieldLabel>
            <Input
              id={`${id}-price`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              className="tabular-nums"
              value={form.price}
              onChange={(e) => set({ price: e.target.value })}
              {...(errors.price ? err('price') : { 'aria-describedby': `${id}-price-help` })}
            />
            {errors.price ? (
              <FieldErr id={`${id}-price-err`}>{errors.price}</FieldErr>
            ) : (
              <span id={`${id}-price-help`} className="type-caption text-muted-foreground" aria-live="polite">
                {countOk && priceOk ? ts('total', { total: f.money(count * priceHalalas, { inline: true }) }) : ' '}
              </span>
            )}
          </Field>
          <Field data-tour="plan-goals" data-invalid={errors.goals ? true : undefined}>
            <FieldLabel htmlFor={`${id}-goals`}>{ts('goals')}</FieldLabel>
            <Input
              id={`${id}-goals`}
              autoComplete="off"
              maxLength={600}
              placeholder={ts('goalsPlaceholder')}
              value={form.goals}
              onChange={(e) => set({ goals: e.target.value })}
              {...(errors.goals ? err('goals') : { 'aria-describedby': `${id}-goals-help` })}
            />
            {errors.goals ? (
              <FieldErr id={`${id}-goals-err`}>{errors.goals}</FieldErr>
            ) : (
              <span id={`${id}-goals-help`} className="type-caption text-muted-foreground">
                {ts('goalsHint')}
              </span>
            )}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {ts('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="plan-save" onClick={submit} disabled={pending} loading={pending}>
            {edit ? ts('editSubmit') : ts('newSubmit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Add session dialog ---------------- */

/** Default date: two days after the last session (drawn 27 → 29 Rajab), never before tomorrow. */
function defaultSessionDate(detail, today) {
  const last = (detail?.sessions ?? []).filter((x) => x.status !== 'cancelled').reduce((m, x) => (x.date > m ? x.date : m), '')
  const tomorrow = addDays(today, 1)
  const after = last ? addDays(last, 2) : tomorrow
  return after > tomorrow ? after : tomorrow
}

function AddSessionDialog({ open, detail, options, onClose }) {
  const t = useTranslations('homeCare')
  const ta = useTranslations('homeCare.plans.addSession')
  const tr = useTranslations('homeCare.reason')
  const ts = useTranslations('homeCare.plans.sheet')
  const locale = useLocale()
  const today = options?.today ?? ''
  const f = usePlanFormat(today)
  const id = React.useId()
  const { exec, pending } = usePlanRun()
  const pracs = React.useMemo(() => options?.practitioners ?? [], [options])
  const [form, setForm] = React.useState({ date: '', time: '09:30', practitionerId: '' })
  const [dateErr, setDateErr] = React.useState(false)
  const key = open ? `${detail?.plan?.id}:${detail?.plan?.updatedAt}` : null
  const [lastKey, setLastKey] = React.useState(null)
  if (key !== lastKey) {
    setLastKey(key)
    if (open && detail) {
      setForm({ date: defaultSessionDate(detail, today), time: detail.plan.time ?? '09:30', practitionerId: detail.plan.practitioner?.id ?? '' })
      setDateErr(false)
    }
  }
  if (!detail) return null
  const plan = detail.plan
  const serviceId = PLAN_TYPE_BY_ID[plan.type]?.serviceId
  const next = (detail.sessions ?? []).reduce((m, x) => Math.max(m, x.no), 0) + 1
  const title = pick(plan.title, locale) || t(`planType.${plan.type}`)

  const submit = async () => {
    if (!form.date || form.date < today) {
      setDateErr(true)
      return
    }
    const res = await exec(
      'add-session',
      { id: plan.id, date: form.date, time: form.time, practitionerId: form.practitionerId || undefined },
      { success: (r) => [t('toasts.session'), t('toasts.sessionDesc', { n: r.session?.no ?? next, date: f.dayYear(form.date) })], pracs },
    )
    if (res) onClose()
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{ta('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{ta('desc', { plan: title, patient: pick(detail.patient?.name, locale) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-invalid={dateErr ? true : undefined}>
            <FieldLabel htmlFor={`${id}-date`}>{ta('date')}</FieldLabel>
            <DateField
              id={`${id}-date`}
              aria-label={ta('date')}
              value={form.date || undefined}
              onChange={(v) => {
                setForm((x) => ({ ...x, date: v }))
                setDateErr(false)
              }}
              today={today || undefined}
              minDate={today || undefined}
              invalid={dateErr}
              aria-describedby={dateErr ? `${id}-date-err` : undefined}
            />
            {dateErr && <FieldErr id={`${id}-date-err`}>{ta('dateError')}</FieldErr>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-time`}>{ta('time')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-time`}
                title={ta('time')}
                aria-label={ta('time')}
                value={form.time}
                onValueChange={(v) => setForm((x) => ({ ...x, time: v }))}
                options={(options?.times ?? []).map((x) => {
                  const v = typeof x === 'string' ? x : x.value
                  return { value: v, label: f.time(v) }
                })}
              />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-prac`}>{ta('practitioner')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-prac`}
                title={ta('practitioner')}
                aria-label={ta('practitioner')}
                value={form.practitionerId}
                onValueChange={(v) => setForm((x) => ({ ...x, practitionerId: v }))}
                options={pracs.map((p) => {
                  const why = blockOf(p, serviceId)
                  const name = pick(p.name, locale)
                  return { value: p.id, label: why && tr.has(why) ? ts('practitionerOff', { name, reason: tr(why, { sex: p.sex ?? 'm' }) }) : name, disabled: Boolean(why) }
                })}
              />
            </Field>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="type-body-sm text-muted-foreground">{ta('price')}</span>
            <span className="type-label-sm text-foreground tabular-nums">
              <bdi>{f.money(plan.priceHalalas)}</bdi>
            </span>
          </div>
          <Alert variant="info">
            <AlertTitle>{ta('note', { n: next })}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {ta('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="session-save" onClick={submit} disabled={pending} loading={pending}>
            {ta('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Pause plan alert ---------------- */

function PauseAlert({ open, detail, onClose }) {
  const t = useTranslations('homeCare')
  const tp = useTranslations('homeCare.plans.pause')
  const { exec, pending } = usePlanRun()
  // Keep the last plan while the alert animates out.
  const [last, setLast] = React.useState(null)
  if (open && detail && detail !== last) setLast(detail)
  const d = open ? detail : last
  if (!d) return null
  const confirm = async (e) => {
    e.preventDefault()
    const res = await exec('pause-plan', { id: d.plan.id }, { success: [t('toasts.paused'), t('toasts.pausedDesc')] })
    if (res) onClose()
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          <AlertDialogTitle>{tp('title')}</AlertDialogTitle>
          <AlertDialogDescription>{tp('desc')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{tp('back')}</AlertDialogCancel>
          <AlertDialogAction data-tour="plan-pause-confirm" onClick={confirm} disabled={pending}>
            {tp('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
