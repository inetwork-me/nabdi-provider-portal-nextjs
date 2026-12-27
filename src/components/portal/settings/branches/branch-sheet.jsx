'use client'

// Sheet · Branch (AR 2029:7524 / EN 2031:28171; map Pass A overlays, §7.1, §7.8, Q3, Q8). Add («أضف فرع», org admin)
// and edit («عدّل الفرع», Q8 builder copy) modes on the same sheet: name AR + «بالإنجليزي» (LTR) · City Select +
// District · Branch phone (landline, plain LTR Input as drawn, D22) + helper · Branch licence (LTR) · «الوحدات في هالفرع»:
// Bookings & cases checked + disabled (core), Home care, Services & prices. Q3: turning Home care off on a branch with
// open visits / active plans shows the warning «فيه # زيارة مفتوحة بهالفرع، تكمل لين تخلص.» (they carry on, D3).
// Footer «إلغاء» + «أضف الفرع» / «احفظ» (primary rightmost; DS SheetFooter). Toasts: branch (new) / saved + name (edit).
// readOnly (a branch the user can't edit): every control disabled, the submit carries the read-only tip.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { LANDLINE_RE, LICENCE_RE } from '@/lib/domain/settings'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
import { ReadOnlyTip } from '@/components/portal/settings/shared/settings-card'

function initial(row, locale) {
  if (!row) return { nameAr: '', nameEn: '', cityKey: '', district: '', phone: '', licence: '', homeCare: true, services: true }
  return {
    nameAr: row.name?.ar ?? '',
    nameEn: row.name?.en ?? '',
    cityKey: row.cityKey ?? '',
    district: pick(row.district, locale),
    phone: row.phone ?? '',
    licence: row.licence ?? '',
    homeCare: row.modules?.homeCare ?? true,
    services: row.modules?.services ?? true,
  }
}

/** row: a branchesPage row (edit) or null (add). cities: [{ key, name }]. mainName: the main branch {ar,en} (services hint). */
export function BranchSheet({ open, onOpenChange, row, cities, mainName, readOnly }) {
  const t = useTranslations('settings.sheets.branch')
  const ts = useTranslations('settings')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const uid = React.useId()
  const { run, pending } = useModuleAction('settings')
  const edit = Boolean(row)
  const [form, setForm] = React.useState(() => initial(row, locale))
  const [errors, setErrors] = React.useState({})
  const key = open ? (row?.id ?? 'new') : null
  const [last, setLast] = React.useState(null)
  if (key !== last) {
    setLast(key)
    if (key) {
      setForm(initial(row, locale))
      setErrors({})
    }
  }
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const off = readOnly || pending

  const submit = async () => {
    const e = {}
    if (!form.nameAr.trim()) e.nameAr = te('nameRequired')
    if (!form.nameEn.trim()) e.nameEn = te('nameEnRequired')
    if (!form.cityKey) e.cityKey = te('cityRequired')
    if (!LANDLINE_RE.test(form.phone.trim())) e.phone = te('phoneInvalid')
    if (!LICENCE_RE.test(form.licence.trim().toUpperCase())) e.licence = te('licenceInvalid')
    setErrors(e)
    if (Object.keys(e).length) return
    const district = form.district.trim()
    const body = {
      ...(edit ? { id: row.id } : {}),
      name: { ar: form.nameAr.trim(), en: form.nameEn.trim() },
      cityKey: form.cityKey,
      district: !district ? null : edit && row.district ? { ...row.district, [locale]: district } : district,
      phone: form.phone.trim(),
      licence: form.licence.trim().toUpperCase(),
      modules: { homeCare: form.homeCare, services: form.services },
    }
    const name = locale === 'ar' ? body.name.ar : body.name.en
    const res = await run('branch-save', body, {
      success: edit ? [ts('toasts.saved.title'), name] : [ts('toasts.branch.title'), ts('toasts.branch.body', { branch: name })],
    })
    if (res) onOpenChange?.(false)
  }

  const err = (k) =>
    errors[k] ? (
      <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
        {errors[k]}
      </span>
    ) : null
  const inv = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${uid}-${k}-err` } : {})
  // Q3: a module going off with open work in the branch.
  const openVisits = edit && row.modules?.homeCare && !form.homeCare ? (row.openVisits ?? 0) : 0

  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? t('editTitle') : t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{edit ? pick(row.address, locale) : t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Field className="min-w-0" data-tour="branch-name" data-invalid={errors.nameAr ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-nameAr`}>{t('name')}</FieldLabel>
              <Input id={`${uid}-nameAr`} dir="rtl" lang="ar" className="text-start" value={form.nameAr} maxLength={80} disabled={off} onChange={(e) => set({ nameAr: e.target.value })} {...inv('nameAr')} />
              {err('nameAr')}
            </Field>
            <Field className="min-w-0" data-tour="branch-name-en" data-invalid={errors.nameEn ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-nameEn`}>{t('nameEn')}</FieldLabel>
              <Input id={`${uid}-nameEn`} dir="ltr" lang="en" className="text-start" value={form.nameEn} maxLength={80} disabled={off} onChange={(e) => set({ nameEn: e.target.value })} {...inv('nameEn')} />
              {err('nameEn')}
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field className="min-w-0" data-tour="branch-city" data-invalid={errors.cityKey ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-city`}>{t('city')}</FieldLabel>
              <ResponsiveSelect
                id={`${uid}-city`}
                title={t('city')}
                aria-label={t('city')}
                placeholder={t('cityPlaceholder')}
                value={form.cityKey || undefined}
                onValueChange={(v) => set({ cityKey: v })}
                disabled={off}
                invalid={Boolean(errors.cityKey)}
                options={cities.map((c) => ({ value: c.key, label: pick(c.name, locale) }))}
              />
              {err('cityKey')}
            </Field>
            <Field className="min-w-0" data-tour="branch-district">
              <FieldLabel htmlFor={`${uid}-district`}>{t('district')}</FieldLabel>
              <Input id={`${uid}-district`} value={form.district} maxLength={80} disabled={off} onChange={(e) => set({ district: e.target.value })} />
            </Field>
          </div>
          <Field data-tour="branch-phone" data-invalid={errors.phone ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-phone`}>{t('phone')}</FieldLabel>
            <Input
              id={`${uid}-phone`}
              type="tel"
              inputMode="tel"
              dir="ltr"
              className="text-start tabular-nums"
              placeholder="011 456 2200"
              value={form.phone}
              maxLength={14}
              disabled={off}
              onChange={(e) => set({ phone: e.target.value })}
              aria-invalid={errors.phone ? true : undefined}
              aria-describedby={[errors.phone && `${uid}-phone-err`, `${uid}-phone-help`].filter(Boolean).join(' ')}
            />
            <FieldDescription id={`${uid}-phone-help`} className="type-caption">
              {t('phoneHelp')}
            </FieldDescription>
            {err('phone')}
          </Field>
          <Field data-tour="branch-licence" data-invalid={errors.licence ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-licence`}>{t('licence')}</FieldLabel>
            <Input
              id={`${uid}-licence`}
              dir="ltr"
              className="text-start tabular-nums"
              placeholder="1448-RYD-20417"
              value={form.licence}
              maxLength={14}
              disabled={off}
              onChange={(e) => set({ licence: e.target.value.toUpperCase() })}
              {...inv('licence')}
            />
            {err('licence')}
          </Field>
          <FieldSet className="gap-3" data-tour="branch-modules">
            <FieldLegend>{t('modules.title')}</FieldLegend>
            <ChoiceRow label={t('modules.bookings')} description={t('modules.bookingsDesc')} checked disabled />
            <ChoiceRow
              label={t('modules.homeCare')}
              description={t('modules.homeCareDesc')}
              checked={form.homeCare}
              disabled={off}
              onCheckedChange={(v) => set({ homeCare: v === true })}
            />
            <ChoiceRow
              label={t('modules.services')}
              description={t('modules.servicesDesc', { branch: pick(mainName, locale) })}
              checked={form.services}
              disabled={off}
              onCheckedChange={(v) => set({ services: v === true })}
            />
          </FieldSet>
          {openVisits > 0 && (
            <Alert variant="warning" live>
              <AlertTitle className="whitespace-normal">{t('openVisits', { count: openVisits })}</AlertTitle>
              {/* v1.1 #10 closing-down state (C 2041:16566 / EN 2045:17398). */}
              <AlertDescription>{t('openVisitsBody')}</AlertDescription>
            </Alert>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <ReadOnlyTip reason={readOnly ? ts('readOnlyTip') : null} label={edit ? t('editSubmit') : t('submit')} className="*:w-full">
            <Button data-tour="branch-submit" onClick={submit} disabled={off} loading={pending}>
              {edit ? t('editSubmit') : t('submit')}
            </Button>
          </ReadOnlyTip>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
