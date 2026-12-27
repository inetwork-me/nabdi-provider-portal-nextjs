'use client'

// Practitioner overlays (builder B, Wave 4; map §3, §7.9):
//   PractitionerSheet      «ملف الممارس» (2033:4413 / EN 2037:17677): fetched by id from /{locale}/home-care/practitioners/sheet,
//                          so it opens from any page (Practitioners tab, builder A's Dispatch rows). Footer «عدّل البيانات»
//                          (opens the Edit sheet itself) + «وزّع لها زيارة» (→ Daily dispatch, where the awaiting visits are).
//   PractitionerFormSheet  «أضف ممارس» (2033:4578) / «عدّل بيانات منى» (2035:5381): add-practitioner / edit-practitioner.
//   PausePractitionerAlert «توقّف استقبال الزيارات لمنى؟» (2035:5834): pause-practitioner (Default action, reversible).
//   useResumePractitioner  «رجّع الاستقبال» (not drawn, builder copy): resume-practitioner, no confirm.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { DAILY_LIMITS, PRAC_SERVICES, PROFESSIONS, SCFHS_RE, SERVICE_KEY, normalizeMobile } from '@/lib/domain/homecare'
import { useModuleAction } from '@/hooks/use-module-action'
import { Link } from '@/i18n/navigation'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { PhoneInput } from '@/components/nabdi/phone-input'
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
import { LoadTrack, MultiSelect, PracStatusBadge, PractitionerAvatar, VisitStatusBadge, time12 } from '@/components/portal/home-care/shared'
import { access, can } from '@/lib/domain/roles'
import { branchShort } from '@/components/portal/services/shared/format'

const sexOf = (x) => x?.sex ?? 'm'
const first = (name, locale) => pick(name, locale).split(/\s+/)[0] ?? ''

/** Practitioner sheet data by id (null while loading; { error } on failure). `version` refetches after a change. */
export function usePractitionerData(id, open, version = 0) {
  const locale = useLocale()
  const [data, setData] = React.useState(null)
  React.useEffect(() => {
    if (!open || !id) return
    let alive = true
    fetch(`/${locale}/home-care/practitioners/sheet?id=${encodeURIComponent(id)}`, { headers: { accept: 'application/json' } })
      .then((r) => r.json())
      .then((res) => alive && setData(res?.ok ? res : { error: res?.error ?? 'server' }))
      .catch(() => alive && setData({ error: 'network' }))
    return () => {
      alive = false
    }
  }, [id, open, version, locale])
  // Drop a previous practitioner's data at once when the id changes.
  return data && !data.error && data.practitioner?.id !== id ? null : data
}

/** «تمريض منزلي وغيار جروح» / "Home nursing and wound care". */
function useServicesLine() {
  const t = useTranslations('homeCare.dialogs.pracSheet.serviceShort')
  const locale = useLocale()
  return (ids = []) => {
    const parts = ids
      .map((id) => SERVICE_KEY[id])
      .filter(Boolean)
      .map((k) => t(k))
    if (!parts.length) return ''
    const s = new Intl.ListFormat(locale, { type: 'conjunction' }).format(parts)
    return locale === 'en' ? s.charAt(0).toUpperCase() + s.slice(1) : s
  }
}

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

function KV({ label, children }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="shrink-0 type-body-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-end type-label-sm text-foreground">{children}</dd>
    </div>
  )
}

/* ---------------- Resume ---------------- */

export function useResumePractitioner() {
  const t = useTranslations('homeCare.toasts')
  const locale = useLocale()
  const { run, pending } = useModuleAction('homeCare')
  const resume = React.useCallback(
    (p) =>
      run(
        'resume-practitioner',
        { id: p.id },
        {
          success: [
            t('pracResumed'),
            t('pracResumedDesc', {
              name: first(p.name, locale),
              sex: sexOf(p),
            }),
          ],
        },
      ),
    [run, t, locale],
  )
  return { resume, pending }
}

/* ---------------- Profile sheet ---------------- */

/**
 * id: practitioner id. open / onOpenChange. onChanged(): after an edit / resume from inside the sheet.
 * branchNames ({ id: { name, short } }): names for the subtitle branch when it is outside the form options (D2 «النسيم»).
 * The Edit sheet opens from the footer by itself (no wiring needed on other pages).
 */
export function PractitionerSheet({ id, open, onOpenChange, onChanged, branchNames }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.pracSheet')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  const [version, setVersion] = React.useState(0)
  const [editing, setEditing] = React.useState(false)
  // Keep the last opened id while the sheet closes / hands over to the Edit sheet (the opener may clear its id).
  const [sid, setSid] = React.useState(id)
  if (open && id && id !== sid) setSid(id)
  const data = usePractitionerData(sid, open || editing, version)
  const servicesLine = useServicesLine()
  const { resume, pending } = useResumePractitioner()
  const refresh = () => {
    setVersion((v) => v + 1)
    onChanged?.()
  }
  const { role: sessionRole } = usePageContext()
  const withVehicles = sessionRole === undefined || access(sessionRole, 'vehicle-kit-check') === 'full'

  const p = data?.practitioner
  const sex = sexOf(p)
  const labelBranchId = p && (p.branchLabelId ?? p.homeBranchId ?? p.branchId)
  const branch = p && (data.options?.branches?.find((b) => b.id === labelBranchId) ?? data.branchLabel ?? branchNames?.[labelBranchId])
  const branchName = branch ? branchShort(branch, locale) : (labelBranchId ?? '')
  const assignReason =
    data && !data.rights?.assign
      ? data.reasons?.assign === 'unavailable' ? td('assignUnavailable', { sex }) : data.reasons?.assign === 'closing' ? t('closingTip') : tc('forbidden')
      : undefined
  const editReason = data && !data.rights?.edit ? tc('forbidden') : undefined

  const assignLabel = td('assign', { sex })
  const assignBtn = assignReason ? (
    <Blocked reason={assignReason} label={assignLabel} className="flex-1">
      <Button disabled tabIndex={-1} aria-hidden="true" className="w-full">
        {assignLabel}
      </Button>
    </Blocked>
  ) : (
    <Button asChild className="flex-1" data-tour="prac-sheet-assign">
      <Link href="/home-care" onClick={() => onOpenChange?.(false)}>
        {assignLabel}
      </Link>
    </Button>
  )
  const editLabel = td('edit')
  const editBtn = editReason ? (
    <Blocked reason={editReason} label={editLabel} className="flex-1">
      <Button variant="outline" disabled tabIndex={-1} aria-hidden="true" className="w-full">
        {editLabel}
      </Button>
    </Blocked>
  ) : (
    <Button
      variant="outline"
      className="flex-1"
      disabled={!p}
      onClick={() => {
        setEditing(true)
        onOpenChange?.(false)
      }}
    >
      {editLabel}
    </Button>
  )

  return (
    <>
      <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
        <ResponsiveDialogContent data-tour="prac-sheet">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              {p
                ? p.shiftStart
                  ? td('desc', {
                      branch: branchName,
                      sex,
                      time: time12(p.shiftStart, locale),
                    })
                  : td('descNoShift', { branch: branchName })
                : ' '}
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="gap-4">
            {!data ? (
              <div className="flex flex-col gap-4" aria-busy="true" aria-label={td('loading')}>
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-28 w-full rounded-lg" />
                <Skeleton className="h-20 w-full rounded-lg" />
                <Skeleton className="h-28 w-full rounded-lg" />
              </div>
            ) : data.error ? (
              <Alert variant="destructive">
                <AlertTitle>{td('error')}</AlertTitle>
              </Alert>
            ) : (
              <>
                <div className="flex min-w-0 items-center gap-3">
                  <PractitionerAvatar practitioner={p} />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate type-label text-foreground">{pick(p.name, locale)}</span>
                    <span className="type-caption text-muted-foreground">
                      {[p.type === 'driver' ? t('vehicle.driver') : t(`profession.${p.profession}`, { sex }), servicesLine(p.serviceIds)].filter(Boolean).join(' · ')}
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PracStatusBadge status={p.live?.key} sex={sex} leaveUntil={p.leave?.to} />
                  {p.rating && (
                    <Badge variant="warning" tone="soft">
                      {td('rating', {
                        value: Number(p.rating.value).toFixed(1),
                        count: p.rating.count,
                      })}
                    </Badge>
                  )}
                </div>
                {p.paused && (
                  <Alert
                    variant="default"
                    action={
                      data.rights?.resume ? (
                        <Button variant="outline" size="sm" loading={pending} onClick={async () => (await resume(p)) && refresh()}>
                          {td('resume')}
                        </Button>
                      ) : undefined
                    }
                  >
                    <AlertTitle>{td('paused', { sex })}</AlertTitle>
                  </Alert>
                )}
                {p.licence?.status === 'pending' && (
                  <Alert variant="warning">
                    <AlertTitle>
                      {td('licencePending', {
                        date: p.licence.dueBy
                          ? formatHijri(p.licence.dueBy, locale, {
                              year: false,
                            })
                          : '—',
                      })}
                    </AlertTitle>
                  </Alert>
                )}
                {p.licence?.status === 'rejected' && (
                  <Alert variant="destructive">
                    <AlertTitle>{td('licenceRejected', { sex })}</AlertTitle>
                  </Alert>
                )}
                <dl className="flex flex-col gap-3 rounded-lg border border-border p-4">
                  <KV label={td('scfhs')}>
                    <bdi dir="ltr" className="tabular-nums">
                      {p.scfhs}
                    </bdi>
                  </KV>
                  <KV label={td('areas', { sex })}>{p.areaNames.map((a) => pick(a.name, locale)).join(' · ')}</KV>
                  <KV label={td('dailyLimit')}>{td('visits', { n: p.dailyLimit })}</KV>
                  {/* v1.2 (2033:4413): «مركبة اليوم · HC-01 · سيارة مجهزة» — roles with vehicles only. */}
                  {withVehicles && p.vehicle?.code && p.live?.key !== 'on-leave' && !p.paused && (
                    <KV label={td('vehicleToday')}>
                      <bdi dir="ltr">{p.vehicle.code}</bdi> · {t(`vehicle.type.${p.vehicle.type}`)}
                    </KV>
                  )}
                </dl>
                <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
                  <dl>
                    <KV label={td('load')}>
                      <span className="tabular-nums">
                        {td('loadValue', {
                          count: p.load.count,
                          limit: p.load.limit,
                        })}
                      </span>
                    </KV>
                  </dl>
                  <LoadTrack
                    value={p.load.ratio}
                    amber={p.load.ratio >= 0.75}
                    aria-label={`${td('load')}: ${td('loadValue', { count: p.load.count, limit: p.load.limit })}`}
                  />
                </div>
                <section className="flex flex-col gap-3 rounded-lg border border-border p-4" aria-labelledby={`${p.id}-today`}>
                  <h3 id={`${p.id}-today`} className="type-title text-foreground">
                    {td('todayVisits', { sex })}
                  </h3>
                  {data.todayVisits.length === 0 ? (
                    <p className="type-body-sm text-muted-foreground">{td('noVisits', { sex })}</p>
                  ) : (
                    <ul className="flex flex-col gap-3">
                      {data.todayVisits.map((v) => (
                        <li key={v.id} className="flex items-center justify-between gap-3">
                          <Link
                            href={`/home-care/visits/${v.id}`}
                            className="min-w-0 truncate rounded-sm type-body-sm text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {td('visitRow', {
                              patient: pick(v.patient?.name, locale),
                              district: pick(v.district?.name, locale),
                              time: time12(v.time, locale),
                            })}
                          </Link>
                          <VisitStatusBadge row={v} className="shrink-0" />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </>
            )}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            {editBtn}
            {assignBtn}
          </ResponsiveDialogFooter>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
      <PractitionerFormSheet
        mode="edit"
        open={editing}
        onOpenChange={setEditing}
        id={sid}
        data={data}
        onDone={() => {
          setEditing(false)
          refresh()
        }}
      />
    </>
  )
}

/* ---------------- Add / Edit sheet ---------------- */

// S10: the raw mobile never reaches the browser. Edit starts with an empty mobile field whose placeholder is the masked
// number («5• ••• 2290»); `mobile` is sent only when the coordinator types a new one.
const localMasked = (m) => String(m ?? '').replace(/^\+966\s*/, '')
const formOf = (data) =>
  data?.form && {
    ...data.form,
    mobileMasked: data.form.mobileMasked ?? data.practitioner?.mobileMasked ?? '',
    mobileLast4: data.form.mobileLast4 ?? data.practitioner?.mobileLast4 ?? null,
  }

function initialForm(mode, form, options, locale, defaultBranch) {
  if (mode === 'edit' && form) {
    const other = locale === 'ar' ? 'en' : 'ar'
    return {
      name: pick(form.name, locale),
      nameOther: form.name?.[other] ?? '',
      sex: form.sex,
      profession: form.profession,
      scfhs: form.scfhs,
      mobile: '',
      mobileMasked: form.mobileMasked ?? '',
      mobileLast4: form.mobileLast4 ?? null,
      branchId: form.branchId,
      dailyLimit: String(form.dailyLimit),
      areas: form.areas ?? [],
      serviceIds: form.serviceIds ?? [],
      licenceLocked: Boolean(form.licenceLocked),
    }
  }
  const branches = options?.branches ?? []
  return {
    name: '',
    nameOther: '',
    sex: 'm',
    profession: 'nurse',
    scfhs: '',
    mobile: '',
    mobileMasked: '',
    mobileLast4: null,
    branchId: branches.find((b) => b.id === defaultBranch)?.id ?? branches[0]?.id ?? '',
    dailyLimit: '5',
    areas: [],
    serviceIds: [],
    licenceLocked: false,
  }
}

/**
 * mode 'add' | 'edit'. Add: options (formOptions: districts, branches). Edit: data = the sheet payload (form + options);
 * when `data` is missing it is fetched by `id`. onDone(result) after the toast.
 */
export function PractitionerFormSheet({ mode = 'add', open, onOpenChange, id, data: given, options: givenOptions, defaultBranch, onDone }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.pracForm')
  const tp = useTranslations('homeCare.practitioners')
  const locale = useLocale()
  const uid = React.useId()
  const { run, pending } = useModuleAction('homeCare')
  const fetched = usePractitionerData(id, open && mode === 'edit' && !given?.form, 0)
  const data = given?.form ? given : fetched
  const options = givenOptions ?? data?.options
  const ready = mode === 'add' || Boolean(data?.form)
  const [form, setForm] = React.useState(() => initialForm(mode, formOf(data), options, locale, defaultBranch))
  const [errors, setErrors] = React.useState({})
  const key = open && ready ? `${mode}:${id ?? ''}` : null
  const [lastKey, setLastKey] = React.useState(null)
  if (key !== lastKey) {
    setLastKey(key)
    if (key) {
      setForm(initialForm(mode, formOf(data), options, locale, defaultBranch))
      setErrors({})
    }
  }
  const set = (patch) => {
    setForm((x) => ({ ...x, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const sex = form.sex
  const districts = options?.districts ?? []
  const branches = options?.branches ?? []

  const submit = async () => {
    const errs = {}
    if (form.name.trim().length < 2) errs.name = td('errors.name')
    if (form.nameOther.trim().length < 2) errs.nameOther = td('errors.nameOther')
    const scfhs = form.scfhs.trim().toUpperCase()
    if (!SCFHS_RE.test(scfhs)) errs.scfhs = t('errors.invalidLicence')
    const keepMobile = mode === 'edit' && !form.mobile.trim()
    const mobile = keepMobile ? null : normalizeMobile(form.mobile)
    if (!keepMobile && !mobile) errs.mobile = t('errors.invalidMobile')
    if (!form.areas.length) errs.areas = td('errors.areas')
    if (!form.serviceIds.length) errs.serviceIds = td('errors.services')
    setErrors(errs)
    if (Object.keys(errs).length) return
    const typed = form.name.trim()
    const other = form.nameOther.trim()
    const body = {
      name: locale === 'ar' ? { ar: typed, en: other } : { ar: other, en: typed },
      sex: form.sex,
      profession: form.profession,
      scfhs,
      ...(keepMobile ? {} : { mobile }),
      branchId: form.branchId,
      dailyLimit: Number(form.dailyLimit),
      areas: form.areas,
      serviceIds: form.serviceIds,
    }
    const res =
      mode === 'edit'
        ? await run('edit-practitioner', { id, ...body }, { success: [t('toasts.pracSaved'), typed] })
        : await run('add-practitioner', body, {
            success: [t('toasts.prac'), t('toasts.pracDesc', { name: typed })],
            tone: 'info',
          })
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  const err = (k) =>
    errors[k] ? (
      <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
        {errors[k]}
      </span>
    ) : null
  const inv = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${uid}-${k}-err` } : {})
  const title = mode === 'edit' ? td('editTitle', { name: first(data?.form?.name, locale) }) : td('addTitle')
  const desc = mode === 'edit' ? td('editDesc', { sex }) : td('addDesc', { sex })

  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{desc}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-3.5">
          {!ready ? (
            <div className="flex flex-col gap-4" aria-busy="true">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <>
              <Field data-tour="prac-name" data-invalid={errors.name ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-name`}>{td('name')}</FieldLabel>
                <Input
                  id={`${uid}-name`}
                  value={form.name}
                  maxLength={80}
                  onChange={(e) => set({ name: e.target.value })}
                  {...inv('name')}
                />
                {err('name')}
              </Field>
              {/* Not drawn (Services review N5): the name in the other language, so the other UI never shows the wrong script. */}
              <Field data-tour="prac-name-other" data-invalid={errors.nameOther ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-name-other`}>{td('nameOther')}</FieldLabel>
                <Input
                  id={`${uid}-name-other`}
                  dir={locale === 'ar' ? 'ltr' : 'rtl'}
                  lang={locale === 'ar' ? 'en' : 'ar'}
                  value={form.nameOther}
                  maxLength={80}
                  onChange={(e) => set({ nameOther: e.target.value })}
                  {...inv('nameOther')}
                />
                {err('nameOther')}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                {/* Not drawn: sex drives the gendered Arabic copy (role «ممرض/ممرضة», «يغطيها/تغطيها»; D14). */}
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${uid}-sex`}>{td('sex')}</FieldLabel>
                  <ResponsiveSelect
                    id={`${uid}-sex`}
                    title={td('sex')}
                    aria-label={td('sex')}
                    value={form.sex}
                    onValueChange={(v) => set({ sex: v })}
                    options={[
                      { value: 'm', label: td('sexM') },
                      { value: 'f', label: td('sexF') },
                    ]}
                  />
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${uid}-role`}>{td('role')}</FieldLabel>
                  <ResponsiveSelect
                    id={`${uid}-role`}
                    title={td('role')}
                    aria-label={td('role')}
                    value={form.profession}
                    onValueChange={(v) => set({ profession: v })}
                    options={(options?.professions ?? PROFESSIONS).map((p) => ({
                      value: p,
                      label: t(`profession.${p}`, { sex }),
                    }))}
                  />
                </Field>
              </div>
              <Field data-tour="prac-scfhs" data-invalid={errors.scfhs ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-scfhs`}>{td('scfhs')}</FieldLabel>
                <Input
                  id={`${uid}-scfhs`}
                  dir="ltr"
                  className="text-start tabular-nums"
                  placeholder="12-RN-45821"
                  value={form.scfhs}
                  maxLength={11}
                  disabled={mode === 'edit' && form.licenceLocked}
                  aria-describedby={mode === 'edit' && form.licenceLocked ? `${uid}-scfhs-lock` : undefined}
                  onChange={(e) => set({ scfhs: e.target.value.toUpperCase() })}
                  {...inv('scfhs')}
                />
                {mode === 'edit' && form.licenceLocked && (
                  <span id={`${uid}-scfhs-lock`} className="type-caption text-muted-foreground">
                    {td('scfhsLocked')}
                  </span>
                )}
                {err('scfhs')}
              </Field>
              <Field data-tour="prac-mobile" data-invalid={errors.mobile ? true : undefined}>
                <FieldLabel htmlFor={`${uid}-mobile`}>{td('mobile')}</FieldLabel>
                <PhoneInput
                  id={`${uid}-mobile`}
                  value={form.mobile}
                  onChange={(e) => set({ mobile: e.target.value })}
                  aria-label={td('mobile')}
                  {...(mode === 'edit' && form.mobileMasked ? { placeholder: localMasked(form.mobileMasked) } : {})}
                  {...inv('mobile')}
                  {...(mode === 'edit' && form.mobileMasked && !errors.mobile ? { 'aria-describedby': `${uid}-mobile-keep` } : {})}
                />
                {mode === 'edit' && form.mobileMasked && (
                  <span id={`${uid}-mobile-keep`} className="type-caption text-muted-foreground">
                    {form.mobileLast4 && (
                      <>
                        {tp('mobileEnding', { last4: '\u2066' + form.mobileLast4 + '\u2069' })}
                        {' · '}
                      </>
                    )}
                    {td('mobileKeep')}
                  </span>
                )}
                {err('mobile')}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${uid}-branch`}>{td('branch')}</FieldLabel>
                  <ResponsiveSelect
                    id={`${uid}-branch`}
                    title={td('branch')}
                    aria-label={td('branch')}
                    value={form.branchId || undefined}
                    onValueChange={(v) => set({ branchId: v })}
                    options={branches.map((b) => ({
                      value: b.id,
                      label: branchShort(b, locale),
                    }))}
                  />
                </Field>
                <Field className="min-w-0">
                  <FieldLabel htmlFor={`${uid}-limit`}>{td('dailyLimit')}</FieldLabel>
                  <ResponsiveSelect
                    id={`${uid}-limit`}
                    title={td('dailyLimit')}
                    aria-label={td('dailyLimit')}
                    value={form.dailyLimit}
                    onValueChange={(v) => set({ dailyLimit: v })}
                    options={(options?.dailyLimits ?? DAILY_LIMITS).map((n) => ({
                      value: String(n),
                      label: t('dialogs.pracSheet.visits', { n }),
                    }))}
                  />
                </Field>
              </div>
              <Field data-tour="prac-areas" data-invalid={errors.areas ? true : undefined}>
                <FieldLabel id={`${uid}-areas-label`} htmlFor={`${uid}-areas`}>
                  {td('areas', { sex, mode })}
                </FieldLabel>
                <MultiSelect
                  id={`${uid}-areas`}
                  aria-labelledby={`${uid}-areas-label`}
                  options={districts.map((d) => ({
                    value: d.id,
                    label: pick(d.name, locale),
                  }))}
                  value={form.areas}
                  onChange={(v) => set({ areas: v })}
                  invalid={Boolean(errors.areas)}
                  labels={{
                    placeholder: td('areasPlaceholder'),
                    search: td('areasSearch'),
                    empty: td('areasEmpty'),
                  }}
                />
                {err('areas')}
              </Field>
              <FieldSet data-tour="prac-services" className="gap-0" aria-invalid={errors.serviceIds ? true : undefined}>
                <FieldLegend variant="label" className="mb-2">
                  {td('services', { sex, mode })}
                </FieldLegend>
                {PRAC_SERVICES.map((sid) => (
                  <ChoiceRow
                    key={sid}
                    label={t(`servicesOffered.${SERVICE_KEY[sid]}`)}
                    checked={form.serviceIds.includes(sid)}
                    onCheckedChange={(on) =>
                      set({
                        serviceIds:
                          on === true
                            ? PRAC_SERVICES.filter((x) => x === sid || form.serviceIds.includes(x))
                            : form.serviceIds.filter((x) => x !== sid),
                      })
                    }
                    className="min-h-0 py-1 max-lg:min-h-11"
                  />
                ))}
                {err('serviceIds')}
              </FieldSet>
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour={mode === 'add' ? 'prac-save' : 'prac-edit-save'} onClick={submit} disabled={pending || !ready} loading={pending}>
            {mode === 'edit' ? td('editSubmit') : td('addSubmit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Pause ---------------- */

/** practitioner: { id, name, sex }. */
export function PausePractitionerAlert({ practitioner: p, open, onOpenChange, onDone }) {
  const t = useTranslations('homeCare.toasts')
  const td = useTranslations('homeCare.dialogs.pausePrac')
  const locale = useLocale()
  const { run, pending } = useModuleAction('homeCare')
  if (!p) return null
  const name = first(p.name, locale)
  const confirm = async (e) => {
    e.preventDefault()
    const res = await run(
      'pause-practitioner',
      { id: p.id },
      {
        success: [t('pracPaused'), t('pracPausedDesc', { name, sex: sexOf(p) })],
      },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <AlertDialogContent size="sm" className="sm:max-w-[min(440px,calc(100%-2rem))]">
        <AlertDialogHeader>
          <AlertDialogTitle>{td('title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>{td('desc', { sex: sexOf(p) })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{td('back')}</AlertDialogCancel>
          <AlertDialogAction data-tour="prac-pause-confirm" onClick={confirm} disabled={pending}>
            {td('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Can the session open the staff schedule (Wave 3 page, admin only)? */
export function useCanViewSchedule() {
  const { role } = usePageContext()
  return can(role, 'staff-schedules')
}
