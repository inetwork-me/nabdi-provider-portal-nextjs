'use client'

// Services overlays (map §3.10–3.22) behind one provider, so the page top, the tables, the pending cards and the
// detail page open the same sheet / dialogs:
//   openAdd({ mode: 'add' | 'edit' | 'resend', service })   Add service sheet (3.10). 'edit' = «عدّل الطلب» on a pending
//                                                           NEW service; 'resend' = «عدّل وأرسل من جديد» (declined)
//   openPrice(service)                                      Edit price dialog (3.11 within 15% / 3.12 over → review)
//   openHide(service) · show(service)                       Hide alert (3.13); showing again needs no confirm
//   openWithdraw(service, request) · openDelete(service)    Withdraw (3.14) / Delete (3.15) destructive alerts
// Toasts 3.17–3.22 via useModuleAction('services'). Money in halalas; the dialog shows the % change and the payout
// (commission.breakdown, Nabdi channel paid online = «يوصلك من كل حجز»).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatAmount } from '@/lib/money'
import { canWrite, access } from '@/lib/domain/roles'
import { breakdown } from '@/lib/domain/commission'
import { CATEGORIES, DURATIONS, priceDecisionFor } from '@/lib/domain/services'
import { useModuleAction } from '@/hooks/use-module-action'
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
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { CurrencyInput } from '@/components/nabdi/currency-input'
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
import { usePageContext } from '@/components/portal/pages/page-context'
import { BranchesMultiSelect, MultiSelect } from './shared/branches-multi-select'
import { branchShort, useServicesFormat } from './shared/format'

const Ctx = React.createContext(null)

/** The overlay openers + rights. Outside the provider (loading fallbacks) the openers are no-ops. */
export function useServices() {
  // Loading fallbacks render the same top as the page (no gating yet, like RouteTop before the session arrives).
  return React.useContext(Ctx) ?? { openAdd() {}, openPrice() {}, openHide() {}, show() {}, openWithdraw() {}, openDelete() {}, canAdd: true, canHide: true }
}

/** Input text → halalas or NaN («1,250.5» → 125050). */
export function parseRiyals(text) {
  const s = String(text ?? '').replace(/[,\s]/g, '')
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN
  return Math.round(Number(s) * 100)
}
const amountText = (h) => formatAmount(h).replace(/,/g, '')

/**
 * options: { clinics: [{ id, branchId, specialty }], branches: [{ id, name, short }], rates (the org contract) } (serviceFormOptions + session
 * branches with their short names).
 */
export function ServicesProvider({ options, children }) {
  const { role } = usePageContext()
  const [state, setState] = React.useState(null) // { kind, service, request, mode }
  const close = React.useCallback(() => setState(null), [])
  const { run } = useModuleAction('services')
  const t = useTranslations('services')
  const f = useServicesFormat()

  const value = React.useMemo(
    () => ({
      openAdd: ({ mode = 'add', service = null } = {}) => setState({ kind: 'add', mode, service }),
      openPrice: (service) => setState({ kind: 'price', service }),
      openHide: (service) => setState({ kind: 'hide', service }),
      openWithdraw: (service, request) => setState({ kind: 'withdraw', service, request }),
      openDelete: (service) => setState({ kind: 'delete', service }),
      show: (service) => run('show', { id: service.id }, { success: [t('toasts.shown.title'), t('toasts.shown.body', { name: f.name(service.name) })] }),
      // Coordinator: add / edit home services only (partial 'home-services'); doctor + accountant read only.
      canAdd: canWrite(role, 'edit-service'),
      homeOnly: access(role, 'edit-service') === 'home-services',
      canHide: access(role, 'hide-service') === 'full',
    }),
    [run, t, f, role],
  )

  const s = state ?? {}
  return (
    <Ctx.Provider value={value}>
      {children}
      <AddServiceSheet open={s.kind === 'add'} mode={s.mode} service={s.service} options={options} homeOnly={value.homeOnly} onClose={close} />
      <EditPriceDialog open={s.kind === 'price'} service={s.service} rates={options?.rates} onClose={close} />
      <ConfirmAlert kind={s.kind === 'hide' || s.kind === 'withdraw' || s.kind === 'delete' ? s.kind : null} service={s.service} request={s.request} onClose={close} />
    </Ctx.Provider>
  )
}

/* ---------------- Add service sheet (3.10) ---------------- */

function specialtyOptions(clinics, nursing) {
  const seen = new Map()
  for (const c of clinics) if (c.specialty && !seen.has(c.specialty.en)) seen.set(c.specialty.en, c.specialty)
  if (!seen.has(nursing.en)) seen.set(nursing.en, nursing)
  return [...seen.values()]
}

function initialForm(service, locale, branches, homeOnly) {
  if (service) {
    return {
      name: pick(service.name, locale),
      nameOther: pick(service.name, locale === 'ar' ? 'en' : 'ar'),
      category: service.category ?? 'consult',
      specialty: service.nabdiSpecialty?.en ?? '',
      visitType: homeOnly ? 'home' : (service.visitType ?? 'clinic'),
      durationMin: String(DURATIONS.includes(service.durationMin) ? service.durationMin : 30),
      price: amountText(service.priceHalalas ?? 0),
      branchIds: (service.branchIds?.length ? service.branchIds : [service.branchId]).filter((b) => branches.some((x) => x.id === b)),
      kitIds: service.kitIds ?? [],
    }
  }
  return {
    name: '',
    nameOther: '',
    category: homeOnly ? 'home-care' : 'consult',
    specialty: '',
    visitType: homeOnly ? 'home' : 'clinic',
    durationMin: '30',
    price: '',
    branchIds: branches.length === 1 ? [branches[0].id] : [],
    kitIds: [],
  }
}

function AddServiceSheet({ open, mode = 'add', service, options, homeOnly, onClose }) {
  const t = useTranslations('services')
  const td = useTranslations('services.dialogs.add')
  const locale = useLocale()
  const f = useServicesFormat()
  const id = React.useId()
  const { run, pending } = useModuleAction('services')
  const branches = React.useMemo(() => options?.branches ?? [], [options])
  const kits = options?.kits ?? []
  const nursing = td.raw('nursing')
  const specialties = React.useMemo(() => specialtyOptions(options?.clinics ?? [], nursing), [options, nursing])
  const [form, setForm] = React.useState(() => initialForm(service, locale, branches, homeOnly))
  const [errors, setErrors] = React.useState({})
  const [busy, setBusy] = React.useState(false)

  // Reset whenever the sheet opens (new prefill per opener).
  const key = open ? `${mode}:${service?.id ?? ''}` : null
  const [lastKey, setLastKey] = React.useState(null)
  if (key !== lastKey) {
    setLastKey(key)
    if (open) {
      setForm(initialForm(service, locale, branches, homeOnly))
      setErrors({})
    }
  }

  const set = (patch) => {
    setForm((x) => ({ ...x, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }

  const submit = async () => {
    const priceHalalas = parseRiyals(form.price)
    const errs = {}
    if (form.name.trim().length < 2) errs.name = td('errors.name')
    if (form.nameOther.trim().length < 2) errs.nameOther = td('errors.nameOther')
    if (Number.isNaN(priceHalalas) || priceHalalas < 100) errs.price = td('errors.price')
    if (!form.branchIds.length) errs.branchIds = td('errors.branches')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const sp = specialties.find((x) => x.en === form.specialty) ?? null
    const clinic = sp ? (options?.clinics ?? []).find((c) => c.specialty?.en === sp.en && form.branchIds.includes(c.branchId)) : null
    const typed = form.name.trim()
    // Review N5: one name per language (the drawn field = the UI language, the second field = the other one).
    const other = form.nameOther.trim()
    const name = locale === 'ar' ? { ar: typed, en: other } : { ar: other, en: typed }
    const body = {
      name,
      category: form.category,
      nabdiSpecialty: sp ? { ar: sp.ar, en: sp.en } : null,
      visitType: form.visitType,
      clinicId: clinic?.id ?? null,
      durationMin: Number(form.durationMin),
      priceHalalas,
      branchIds: form.branchIds,
      description: service?.description ?? null,
      // v1.2 (brief §7.9): «العدة المطلوبة» only for home visits; the server drops it for clinic services too.
      kitIds: form.visitType === 'home' ? form.kitIds : [],
    }
    const success = [t('toasts.sent.title'), t('toasts.sent.body', { name: typed })]
    setBusy(true)
    try {
      let res
      if (mode === 'resend') res = await run('resend', { id: service.id, ...body }, { success })
      // «عدّل الطلب» on a pending NEW service: edited in place (same service + request id, reply-by kept; review S3 server
      // action `edit-pending`), not withdraw + add.
      else if (mode === 'edit') res = await run('edit-pending', { id: service.id, ...body }, { success })
      else res = await run('add', body, { success })
      if (res) onClose()
    } finally {
      setBusy(false)
    }
  }

  const title = mode === 'resend' ? td('resendTitle') : mode === 'edit' ? td('editTitle') : td('title')
  const working = busy || pending
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !o && !working && onClose()}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{td('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="service-sheet" className="gap-4">
          <Field data-tour="service-name" data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={`${id}-name`}>{td('name')}</FieldLabel>
            <Input
              id={`${id}-name`}
              value={form.name}
              maxLength={80}
              onChange={(e) => set({ name: e.target.value })}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${id}-name-err` : undefined}
            />
            {errors.name && <FieldErr id={`${id}-name-err`}>{errors.name}</FieldErr>}
          </Field>
          {/* Not drawn (review N5): the name in the other language, so the EN UI / export never shows Arabic. */}
          <Field data-tour="service-name-other" data-invalid={errors.nameOther ? true : undefined}>
            <FieldLabel htmlFor={`${id}-name-other`}>{td('nameOther')}</FieldLabel>
            <Input
              id={`${id}-name-other`}
              dir={locale === 'ar' ? 'ltr' : 'rtl'}
              lang={locale === 'ar' ? 'en' : 'ar'}
              value={form.nameOther}
              maxLength={80}
              onChange={(e) => set({ nameOther: e.target.value })}
              aria-invalid={errors.nameOther ? true : undefined}
              aria-describedby={errors.nameOther ? `${id}-name-other-err` : undefined}
            />
            {errors.nameOther && <FieldErr id={`${id}-name-other-err`}>{errors.nameOther}</FieldErr>}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-cat`}>{td('category')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-cat`}
                title={td('category')}
                aria-label={td('category')}
                value={form.category}
                onValueChange={(v) => set({ category: v })}
                options={CATEGORIES.map((c) => ({ value: c, label: t(`category.${c}`) }))}
              />
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-sp`}>{td('specialty')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-sp`}
                title={td('specialty')}
                aria-label={td('specialty')}
                placeholder={td('specialtyNone')}
                value={form.specialty || undefined}
                onValueChange={(v) => set({ specialty: v })}
                options={specialties.map((x) => ({ value: x.en, label: pick(x, locale) }))}
              />
            </Field>
          </div>
          <Field data-tour="service-visit-type">
            <FieldLabel id={`${id}-visit-label`}>{td('visitType')}</FieldLabel>
            <RadioGroup aria-labelledby={`${id}-visit-label`} value={form.visitType} onValueChange={(v) => set({ visitType: v })} className="gap-0">
              <ChoiceRow control="radio" value="clinic" label={t('visitType.clinic')} disabled={homeOnly} className="min-h-0 py-1.5 max-lg:min-h-11" />
              <ChoiceRow control="radio" value="home" label={t('visitType.home')} className="min-h-0 py-1.5 max-lg:min-h-11" />
            </RadioGroup>
          </Field>
          {/* v1.2 Q5 (B 2021:3127 / EN 2023:12377): the kit a home visit needs, under «نوع الزيارة»; home visits only. */}
          {form.visitType === 'home' && (
            <Field data-tour="service-kits">
              <FieldLabel id={`${id}-kits-label`} htmlFor={`${id}-kits`}>
                {td('kits')}
              </FieldLabel>
              <MultiSelect
                id={`${id}-kits`}
                aria-labelledby={`${id}-kits-label`}
                aria-describedby={`${id}-kits-hint`}
                options={kits.map((k) => ({ value: k.id, label: pick(k.name, locale) }))}
                value={form.kitIds}
                onChange={(v) => set({ kitIds: v })}
                labels={{ placeholder: td('kitsPlaceholder'), search: td('kitsSearch'), empty: td('kitsEmpty'), title: td('kits') }}
              />
              <span id={`${id}-kits-hint`} className="type-caption text-muted-foreground">
                {td('kitsHint')}
              </span>
            </Field>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${id}-dur`}>{td('duration')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-dur`}
                title={td('duration')}
                aria-label={td('duration')}
                value={form.durationMin}
                onValueChange={(v) => set({ durationMin: v })}
                options={DURATIONS.map((m) => ({ value: String(m), label: f.minutes(m) }))}
              />
            </Field>
            <Field data-tour="service-price" className="min-w-0" data-invalid={errors.price ? true : undefined}>
              <FieldLabel htmlFor={`${id}-price`}>{td('price')}</FieldLabel>
              <CurrencyInput
                id={`${id}-price`}
                value={form.price}
                onChange={(e) => set({ price: e.target.value })}
                aria-invalid={errors.price ? true : undefined}
                aria-describedby={errors.price ? `${id}-price-err` : undefined}
              />
              {errors.price && <FieldErr id={`${id}-price-err`}>{errors.price}</FieldErr>}
            </Field>
          </div>
          <Field data-tour="service-branches" data-invalid={errors.branchIds ? true : undefined}>
            <FieldLabel id={`${id}-br-label`} htmlFor={`${id}-br`}>
              {td('branches')}
            </FieldLabel>
            <BranchesMultiSelect
              id={`${id}-br`}
              aria-labelledby={`${id}-br-label`}
              options={branches.map((b) => ({ value: b.id, label: branchShort(b, locale) }))}
              value={form.branchIds}
              onChange={(v) => set({ branchIds: v })}
              invalid={Boolean(errors.branchIds)}
              labels={{ placeholder: td('branchesPlaceholder'), search: td('branchesSearch'), empty: td('branchesEmpty') }}
            />
            {errors.branchIds && <FieldErr id={`${id}-br-err`}>{errors.branchIds}</FieldErr>}
          </Field>
          <Alert variant="info">
            <AlertTitle>{td('note')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={working}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="service-submit" onClick={submit} disabled={working} loading={working}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

function FieldErr({ id, children }) {
  return (
    <span id={id} role="alert" className="type-caption text-destructive">
      {children}
    </span>
  )
}

/* ---------------- Edit price dialog (3.11 / 3.12) ---------------- */

/**
 * Signed % change from the 15% baseline (last Nabdi-approved price) for display, kept on its side of the bound: 2
 * decimals near the limit (14–16%: 287.51 → "+15.01%", never "+15%"), 1 decimal elsewhere. Over the limit rounds away
 * from 15; within it rounds normally and is capped at 15. → { pct, decimals }
 */
function shownChange(base, next, review) {
  const exact = ((next - base) / base) * 100
  const abs = Math.abs(exact)
  const decimals = abs >= 14 && abs <= 16 ? 2 : 1
  const k = 10 ** decimals
  const shown = review ? Math.max(Math.ceil(abs * k - 1e-9) / k, 15 + 1 / k) : Math.min(Math.round(abs * k) / k, 15)
  return { pct: Math.sign(exact) * shown, decimals }
}

function EditPriceDialog({ open, service, rates, onClose }) {
  const t = useTranslations('services')
  const td = useTranslations('services.dialogs.price')
  const f = useServicesFormat()
  const id = React.useId()
  const { run, pending } = useModuleAction('services')
  const [price, setPrice] = React.useState('')
  const [reason, setReason] = React.useState('')
  const [reasonErr, setReasonErr] = React.useState(false)
  const [lastId, setLastId] = React.useState(null)
  const sid = open ? service?.id : null
  if (sid !== lastId) {
    setLastId(sid)
    if (sid) {
      setPrice(amountText(service.priceHalalas))
      setReason('')
      setReasonErr(false)
    }
  }
  if (!service) return null

  const current = service.priceHalalas
  const next = parseRiyals(price)
  const valid = !Number.isNaN(next) && next >= 100
  // Review S5: the 15% rule is measured from the baseline (last Nabdi-approved price), not the current price.
  const d = valid && next !== current ? priceDecisionFor(service, next) : null
  const range = priceDecisionFor(service, current).range
  const review = d?.decision === 'review'
  const name = f.name(service.name)
  const shown = d ? shownChange(d.baseline || current, next, review) : null

  const submit = async () => {
    if (!d) return
    if (review && reason.trim().length < 3) {
      setReasonErr(true)
      return
    }
    const res = await run(
      'edit-price',
      { id: service.id, priceHalalas: next, ...(review ? { reason: reason.trim() } : {}) },
      review
        ? { success: [t('toasts.review.title'), t('toasts.review.body')], tone: 'info' }
        : { success: [t('toasts.price.title'), t('toasts.price.body', { name, price: f.money(next, { inline: true }) })] },
    )
    if (res) onClose()
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{td('description', { name, price: f.money(current, { inline: true }) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="price-field">
            <FieldLabel htmlFor={`${id}-price`}>{td('label')}</FieldLabel>
            {/* Over the limit is allowed (goes to review): a normal input, not aria-invalid (map §5.6). */}
            <CurrencyInput
              id={`${id}-price`}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              aria-describedby={`${id}-help`}
              aria-invalid={price && !valid ? true : undefined}
            />
            <span id={`${id}-help`} className="type-caption text-muted-foreground">
              {price && !valid ? td('invalid') : td('helper', { min: f.amount(range.min), max: f.amount(range.max) })}
            </span>
          </Field>
          {d && (
            <dl className="flex flex-col gap-3" aria-live="polite">
              <div className="flex items-center justify-between gap-4">
                <dt className="type-body-sm text-muted-foreground">{td('change')}</dt>
                <dd className={review ? 'type-label text-warning-soft-foreground' : 'type-label text-foreground'}>
                  <bdi dir="ltr">{f.change(shown.pct, shown.decimals)}</bdi>
                </dd>
              </div>
              {!review && (
                <div className="flex items-center justify-between gap-4">
                  <dt className="type-body-sm text-muted-foreground">{td('earn')}</dt>
                  <dd className="type-price text-primary">
                    <bdi>{f.money(breakdown(next, { channel: 'nabdi', payment: 'online', ...(rates ? { rates } : {}) }).earn)}</bdi>
                  </dd>
                </div>
              )}
            </dl>
          )}
          {d && (
            <Alert variant={review ? 'warning' : 'success'}>
              {/* Copy follows the decision, direction-neutral (a decrease is not "above"; review S13 / Q11). */}
              <AlertTitle>{review ? td('review') : td('ok')}</AlertTitle>
            </Alert>
          )}
          {review && (
            <Field data-invalid={reasonErr ? true : undefined}>
              <FieldLabel htmlFor={`${id}-reason`}>{td('reason')}</FieldLabel>
              <Textarea
                id={`${id}-reason`}
                value={reason}
                maxLength={500}
                required
                aria-required="true"
                onChange={(e) => {
                  setReason(e.target.value)
                  setReasonErr(false)
                }}
                aria-invalid={reasonErr ? true : undefined}
                aria-describedby={reasonErr ? `${id}-reason-err` : undefined}
                className="h-24"
              />
              {reasonErr && <FieldErr id={`${id}-reason-err`}>{t('errors.reasonRequired')}</FieldErr>}
            </Field>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="price-save" onClick={submit} disabled={!d || pending} loading={pending}>
            {review ? td('send') : td('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Hide / Withdraw / Delete alerts (3.13–3.15) ---------------- */

function ConfirmAlert({ kind, service, request, onClose }) {
  const t = useTranslations('services')
  const f = useServicesFormat()
  const { run, pending } = useModuleAction('services')
  const [last, setLast] = React.useState({ kind: null, service: null, request: null })
  if (kind && (kind !== last.kind || service !== last.service)) setLast({ kind, service, request })
  const k = kind ?? last.kind
  const svc = kind ? service : last.service
  const req = kind ? request : last.request
  if (!k || !svc) return null
  const name = f.name(svc.name)
  const ns = `dialogs.${k}`
  const body = k === 'withdraw' && (req?.type === 'price' || svc.status === 'price-review') ? t(`${ns}.bodyPrice`) : t(`${ns}.body`)

  const confirm = async (e) => {
    e.preventDefault()
    const toast = { hide: 'hidden', withdraw: 'withdrawn', delete: 'deleted' }[k]
    const res = await run(k, { id: svc.id }, { success: [t(`toasts.${toast}.title`), t(`toasts.${toast}.body`, { name })] })
    if (res) onClose()
  }

  return (
    <AlertDialog open={Boolean(kind)} onOpenChange={(o) => !o && !pending && onClose()}>
      <AlertDialogContent size="md" tone={k === 'hide' ? 'default' : 'destructive'}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`${ns}.title`, { name })}</AlertDialogTitle>
          <AlertDialogDescription>{body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t(`${ns}.cancel`)}</AlertDialogCancel>
          <AlertDialogAction data-tour={{ hide: 'hide-confirm', withdraw: 'withdraw-confirm', delete: 'delete-confirm' }[k]} onClick={confirm} disabled={pending}>
            {t(`${ns}.confirm`)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
