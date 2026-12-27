'use client'

// v1.2 Sheets «أضف مركبة» (B 2071:14775 / EN 2073:22961) and «عدّل HC-01» (2071:15176 / 2073:23184), 560 wide
// (Bottom Sheet below 768). Fields (DS controls only):
//   code (disabled Input, «يطلع تلقائي») + type Select (hint: ambulance → driver name + mobile: DS Input + PhoneInput,
//   D10, not drawn) · plate = letters Input + number Input + live Plate sm (hint with the auto Latin letters) ·
//   branch Select + visits per day Select · «الخدمات اللي تغطيها» Multi-select (the branch's home services) ·
//   «العدة اللي فيها» checklist in 2 columns (ambulance kits only for an ambulance) · «الطاقم الافتراضي» Multi-select ·
//   registration / insurance / inspection Date Fields (shared Hijri picker; 3 in a row in AR, EN wraps inspection).
// add-vehicle / edit-vehicle → toast «انضافت المركبة» / «انحفظت التعديلات» «HC-06 · سيارة مجهزة».
// Tour anchors: vehicle-plate-letters · vehicle-plate-number · vehicle-plate-preview · vehicle-services · vehicle-kits ·
// vehicle-doc-insurance · vehicle-save.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { latinOf, normalizeLetters, normalizePlateNumber } from '@/lib/domain/plate'
import { normalizeMobile } from '@/lib/domain/homecare'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { MultiSelect } from '@/components/nabdi/multi-select'
import { PhoneInput } from '@/components/nabdi/phone-input'
import { Plate } from '@/components/nabdi/plate'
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
  useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { chipKeys } from './format'
import { LtrCodes } from './ltr-codes'
import { useVehicleData } from './use-vehicle-data'

const DOCS = ['registration', 'insurance', 'inspection']

function initialForm(mode, form, options, defaultBranch, locale) {
  if (mode === 'edit' && form) {
    return {
      type: form.type,
      letters: form.plate?.letters ?? '',
      number: form.plate?.number ?? '',
      branchId: form.branchId,
      visitsPerDay: String(form.visitsPerDay ?? 6),
      serviceIds: form.serviceIds ?? [],
      kitIds: form.kitIds ?? [],
      defaultCrew: form.defaultCrew ?? [],
      docs: { registration: form.docs?.registration ?? null, insurance: form.docs?.insurance ?? null, inspection: form.docs?.inspection ?? null },
      driverName: form.driver ? pick(form.driver.name, locale) : '',
      driverMobile: '',
      driverMasked: form.driver?.mobileMasked ?? null,
    }
  }
  const branches = options?.branches ?? []
  return {
    type: 'equipped',
    letters: '',
    number: '',
    branchId: branches.some((b) => b.id === defaultBranch) ? defaultBranch : (branches[0]?.id ?? ''),
    visitsPerDay: '6',
    serviceIds: [],
    kitIds: [],
    defaultCrew: [],
    docs: { registration: null, insurance: null, inspection: null },
    driverName: '',
    driverMobile: '',
    driverMasked: null,
  }
}

function SheetForm({ mode, code, data, defaultBranch, onClose }) {
  const t = useTranslations('homeCare.vehicleForm')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const uid = React.useId()
  const mobile = useResponsiveDialogIsMobile()
  const size = mobile ? 'xl' : 'default'
  const { run, pending } = useModuleAction('homeCare')
  const options = data.options
  const [f, setF] = React.useState(() => initialForm(mode, data.form, options, defaultBranch, locale))
  const [errors, setErrors] = React.useState({})
  const set = (patch) => {
    setF((x) => ({ ...x, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const branches = options?.branches ?? []
  // Edit: the vehicle's own branch stays selectable even if it isn't in the add list.
  const branch = branches.find((b) => b.id === f.branchId) ?? data.detail?.vehicle?.branch ?? null
  const branchName = pick(branch?.name, locale)
  const services = (options?.services ?? []).filter((x) => !x.branchId || x.branchId === f.branchId)
  const chipOf = (s) => {
    const key = chipKeys([s.id])[0]
    return key ? th(`vehicle.serviceChips.${key}`) : pick(s.name, locale)
  }
  const kits = (options?.kits ?? []).filter((k) => !k.ambulance || f.type === 'ambulance' || f.kitIds.includes(k.id))
  const crew = (options?.practitioners ?? []).filter((p) => p.branchId === f.branchId)
  const letters = normalizeLetters(f.letters)
  const number = normalizePlateNumber(f.number)
  const latin = letters ? latinOf(letters) : ''
  const type = th(`vehicle.type.${f.type}`)

  const submit = async () => {
    const errs = {}
    if (!letters || !number) errs.plate = t('errors.plate')
    if (!f.serviceIds.length) errs.serviceIds = t('errors.services')
    let mobileNorm = null
    if (f.type === 'ambulance') {
      if (f.driverName.trim().length < 2) errs.driverName = t('errors.driverName')
      const keep = mode === 'edit' && f.driverMasked && !f.driverMobile.trim()
      if (!keep) {
        mobileNorm = normalizeMobile(f.driverMobile)
        if (!mobileNorm) errs.driverMobile = t('errors.driverMobile')
      }
    }
    setErrors(errs)
    if (Object.keys(errs).length) return
    const body = {
      type: f.type,
      plate: { letters, number },
      branchId: f.branchId,
      visitsPerDay: Number(f.visitsPerDay),
      serviceIds: f.serviceIds,
      kitIds: f.kitIds.filter((id) => kits.some((k) => k.id === id)),
      defaultCrew: f.defaultCrew.filter((id) => crew.some((p) => p.id === id)),
      docs: f.docs,
      ...(f.type === 'ambulance' ? { driver: { name: f.driverName.trim(), ...(mobileNorm ? { mobile: mobileNorm } : {}) } } : {}),
    }
    const res =
      mode === 'edit'
        ? await run('edit-vehicle', { code, ...body }, { success: (r) => [th('toasts.vehicleSaved'), th('toasts.vehicleSavedDesc', { code: r.vehicle?.code ?? code, type })] })
        : await run('add-vehicle', body, { success: (r) => [th('toasts.vehicleAdded'), th('toasts.vehicleAddedDesc', { code: r.vehicle?.code ?? '', type })] })
    if (res) onClose(res)
  }

  const err = (k) =>
    errors[k] ? (
      <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
        {errors[k]}
      </span>
    ) : null
  const inv = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${uid}-${k}-err` } : {})
  const hint = (id, text) => (
    <span id={id} className="type-caption text-muted-foreground">
      {text}
    </span>
  )

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>{mode === 'edit' ? <LtrCodes text={t('editTitle', { code })} /> : t('addTitle')}</ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{mode === 'edit' ? t('editDesc', { type, branch: branchName }) : t('addDesc')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-5">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field className="min-w-0">
            <FieldLabel htmlFor={`${uid}-code`}>{t('code')}</FieldLabel>
            <Input id={`${uid}-code`} size={size} dir="ltr" className={locale === 'ar' ? 'text-end' : 'text-start'} value={mode === 'edit' ? code : (options?.nextCode ?? '')} disabled aria-describedby={`${uid}-code-hint`} />
            {hint(`${uid}-code-hint`, t('codeHint'))}
          </Field>
          <Field className="min-w-0">
            <FieldLabel htmlFor={`${uid}-type`}>{t('type')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-type`}
              title={t('type')}
              aria-label={t('type')}
              size={size}
              value={f.type}
              onValueChange={(v) => set({ type: v })}
              options={(options?.types ?? ['car', 'equipped', 'ambulance']).map((x) => ({ value: x, label: th(`vehicle.type.${x}`) }))}
            />
            {hint(`${uid}-type-hint`, t('typeHint'))}
          </Field>
        </div>
        {f.type === 'ambulance' && (
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <Field className="min-w-0" data-invalid={errors.driverName ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-dname`}>{t('driverName')}</FieldLabel>
              <Input id={`${uid}-dname`} size={size} value={f.driverName} maxLength={60} onChange={(e) => set({ driverName: e.target.value })} {...inv('driverName')} />
              {err('driverName')}
            </Field>
            <Field className="min-w-0" data-invalid={errors.driverMobile ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-dmobile`}>{t('driverMobile')}</FieldLabel>
              <PhoneInput id={`${uid}-dmobile`} size={size} value={f.driverMobile} onChange={(e) => set({ driverMobile: e.target.value })} aria-label={t('driverMobile')} {...inv('driverMobile')} />
              {f.driverMasked && !errors.driverMobile && hint(`${uid}-dkeep`, t('driverMobileKeep', { masked: f.driverMasked }))}
              {err('driverMobile')}
            </Field>
          </div>
        )}
        <Field data-invalid={errors.plate ? true : undefined}>
          <FieldLabel htmlFor={`${uid}-letters`}>{t('plate')}</FieldLabel>
          <div className="flex items-center gap-2">
            <Input
              id={`${uid}-letters`}
              data-tour="vehicle-plate-letters"
              size={size}
              lang="ar"
              dir="rtl"
              className="min-w-0 flex-1"
              aria-label={t('plateLetters')}
              placeholder={t('plateLettersPlaceholder')}
              value={f.letters}
              maxLength={7}
              onChange={(e) => set({ letters: e.target.value, plate: undefined })}
              {...inv('plate')}
            />
            <Input
              id={`${uid}-number`}
              data-tour="vehicle-plate-number"
              size={size}
              dir="ltr"
              inputMode="numeric"
              className={cn('min-w-0 flex-1 tabular-nums', locale === 'ar' ? 'text-end' : 'text-start')}
              aria-label={t('plateNumber')}
              placeholder={t('plateNumberPlaceholder')}
              value={f.number}
              maxLength={4}
              onChange={(e) => set({ number: e.target.value.replace(/[^\d٠-٩]/g, ''), plate: undefined })}
              {...inv('plate')}
            />
            <span data-tour="vehicle-plate-preview" className="inline-flex shrink-0">
              <Plate size="sm" number={number ?? '—'} letters={letters ?? ''} lettersLatin={latin} />
            </span>
          </div>
          {errors.plate ? err('plate') : hint(`${uid}-plate-hint`, latin ? t('plateHint', { latin }) : t('plateHintEmpty'))}
        </Field>
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field className="min-w-0">
            <FieldLabel htmlFor={`${uid}-branch`}>{t('branch')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-branch`}
              title={t('branch')}
              aria-label={t('branch')}
              size={size}
              value={f.branchId || undefined}
              onValueChange={(v) => set({ branchId: v, defaultCrew: [], serviceIds: [] })}
              options={(branch && !branches.some((b) => b.id === branch.id) ? [branch, ...branches] : branches).map((b) => ({ value: b.id, label: pick(b.name, locale).replace(/^فرع\s+/, '').replace(/\s+branch$/i, '') }))}
            />
          </Field>
          <Field data-tour="vehicle-per-day" className="min-w-0">
            <FieldLabel htmlFor={`${uid}-perday`}>{t('perDay')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-perday`}
              title={t('perDay')}
              aria-label={t('perDay')}
              size={size}
              value={f.visitsPerDay}
              onValueChange={(v) => set({ visitsPerDay: v })}
              options={(options?.visitsPerDay ?? [6]).map((n) => ({ value: String(n), label: t('perDayValue', { n }) }))}
            />
          </Field>
        </div>
        <Field data-tour="vehicle-services" data-invalid={errors.serviceIds ? true : undefined}>
          <FieldLabel id={`${uid}-svc-label`} htmlFor={`${uid}-svc`}>
            {t('services')}
          </FieldLabel>
          <MultiSelect
            id={`${uid}-svc`}
            aria-labelledby={`${uid}-svc-label`}
            aria-describedby={`${uid}-svc-hint`}
            size={size}
            options={services.map((s) => ({ value: s.id, label: chipOf(s) }))}
            value={f.serviceIds}
            onChange={(v) => set({ serviceIds: v })}
            invalid={Boolean(errors.serviceIds)}
            labels={{ placeholder: t('servicesPlaceholder'), search: t('servicesSearch'), empty: t('servicesEmpty'), title: t('services') }}
          />
          {errors.serviceIds ? err('serviceIds') : hint(`${uid}-svc-hint`, t('servicesHint', { branch: branchName }))}
        </Field>
        <fieldset data-tour="vehicle-kits" className="flex flex-col">
          <legend className="mb-3 type-label-sm text-foreground">{t('kits')}</legend>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 max-sm:grid-cols-1">
            {kits.map((k) => (
              <ChoiceRow
                key={k.id}
                id={`${uid}-kit-${k.id}`}
                label={pick(k.name, locale)}
                checked={f.kitIds.includes(k.id)}
                onCheckedChange={(on) => set({ kitIds: on === true ? [...f.kitIds, k.id] : f.kitIds.filter((x) => x !== k.id) })}
                className="min-h-0 py-0.5 max-md:min-h-11"
              />
            ))}
          </div>
        </fieldset>
        <Field>
          <FieldLabel id={`${uid}-crew-label`} htmlFor={`${uid}-crew`}>
            {t('crew')}
          </FieldLabel>
          <MultiSelect
            id={`${uid}-crew`}
            aria-labelledby={`${uid}-crew-label`}
            aria-describedby={`${uid}-crew-hint`}
            size={size}
            options={crew.map((p) => ({ value: p.id, label: pick(p.name, locale) }))}
            value={f.defaultCrew}
            onChange={(v) => set({ defaultCrew: v })}
            labels={{ placeholder: t('crewPlaceholder'), search: t('crewSearch'), empty: t('crewEmpty'), title: t('crew') }}
          />
          {hint(`${uid}-crew-hint`, t('crewHint'))}
        </Field>
        <div className={cn('grid gap-3 max-sm:grid-cols-1', locale === 'ar' ? 'grid-cols-3' : 'grid-cols-2')}>
          {DOCS.map((k) => (
            <Field key={k} className="min-w-0" data-tour={k === 'insurance' ? 'vehicle-doc-insurance' : undefined}>
              <FieldLabel htmlFor={`${uid}-doc-${k}`}>{t(k)}</FieldLabel>
              <DateField
                id={`${uid}-doc-${k}`}
                size={size}
                value={f.docs[k]}
                today={data.today}
                minDate={mode === 'add' ? data.today : undefined}
                onChange={(v) => set({ docs: { ...f.docs, [k]: v } })}
                aria-label={t(k)}
              />
            </Field>
          ))}
        </div>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild>
          <Button variant="outline" disabled={pending}>
            {t('cancel')}
          </Button>
        </ResponsiveDialogClose>
        <Button data-tour="vehicle-save" onClick={submit} disabled={pending} loading={pending}>
          {mode === 'edit' ? t('editSubmit') : t('addSubmit')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/**
 * mode 'add' | 'edit'; code (edit); data: { detail?, form, options, today } when the caller has it (else fetched).
 * defaultBranch: the session branch (Add). onDone(res) after a save.
 */
export function VehicleSheet({ mode = 'add', open, onOpenChange, code, data: given, defaultBranch, onDone }) {
  const t = useTranslations('homeCare.vehicleForm')
  const tc = useTranslations('common.errors')
  const data = useVehicleData(mode === 'edit' ? code : '', open, given)
  const ready = data && !data.error && data.options && (mode === 'add' || data.form)
  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="md:w-[min(560px,100%)]">
        {ready ? (
          <SheetForm
            key={`${mode}|${code ?? ''}`}
            mode={mode}
            code={code}
            data={data}
            defaultBranch={defaultBranch}
            onClose={(res) => {
              onOpenChange?.(false)
              onDone?.(res)
            }}
          />
        ) : (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>{mode === 'edit' ? <LtrCodes text={t('editTitle', { code })} /> : t('addTitle')}</ResponsiveDialogTitle>
              <ResponsiveDialogDescription>{mode === 'add' ? t('addDesc') : ''}</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody aria-busy={!data?.error || undefined} className="gap-4">
              {data?.error ? (
                <Alert variant="destructive" live>
                  <AlertDescription>{tc('server')}</AlertDescription>
                </Alert>
              ) : (
                Array.from({ length: 7 }, (_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg" />)
              )}
            </ResponsiveDialogBody>
          </>
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
