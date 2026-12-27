'use client'

// Sheet · Clinic (AR 2029:7838 / EN 2031:28299; map Pass A overlays, §7.8, Q8, Q12, Q14). Description = the branch.
// «تخصص نبضي» Select (the portal's 33 specialties, D6) + «من قائمة نبضي · 33 تخصص» · «اسم العيادة» (prefilled
// «عيادة {specialty}» until typed) · «الأطباء» MultiSelect of the branch's doctors (drawn as a single Select; optional:
// «تقدر تضيف أطباء بعدين») · «الظهور»: «تطلع للمرضى في نبضي» checked (add only; in edit the row switch owns it) · Info
// note. Footer «إلغاء» + «أضف العيادة» / «احفظ». Toasts: clinic «{clinic} · {branch}» (add) / saved + name (edit).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { SPECIALTIES, specialtyOf } from '@/lib/domain/specialties'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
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
import { MultiSelect } from '@/components/portal/multi-select'
import { ReadOnlyTip } from '@/components/portal/settings/shared/settings-card'

function initial(row, locale) {
  if (!row) return { specialtyCode: '', name: '', nameTouched: false, doctorIds: [], onNabdi: true }
  return { specialtyCode: row.specialtyCode ?? '', name: pick(row.name, locale), nameTouched: true, doctorIds: row.doctorIds ?? [], onNabdi: row.onNabdi }
}

/**
 * row: a clinicsPage row (edit) or null (add). branch: { id, name } (the clinics filter branch). doctors: the branch's
 * doctors [{ id, name }]. specialtyCount: 33.
 */
export function ClinicSheet({ open, onOpenChange, row, branch, doctors, specialtyCount, readOnly }) {
  const t = useTranslations('settings.sheets.clinic')
  const ts = useTranslations('settings')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const uid = React.useId()
  const { run, pending } = useModuleAction('settings')
  const edit = Boolean(row)
  const [form, setForm] = React.useState(() => initial(row, locale))
  const [errors, setErrors] = React.useState({})
  const key = open ? (row?.id ?? `new:${branch?.id}`) : null
  const [last, setLast] = React.useState(null)
  if (key !== last) {
    setLast(key)
    if (key) {
      setForm(initial(row, locale))
      setErrors({})
    }
  }
  const off = readOnly || pending
  const prefill = (code, l = locale) => {
    const s = specialtyOf(code)
    return s ? (l === 'ar' ? `عيادة ${s.name.ar}` : `${s.name.en} Clinic`) : ''
  }
  const pickSpecialty = (code) => {
    setForm((f) => ({ ...f, specialtyCode: code, name: f.nameTouched ? f.name : prefill(code) }))
    setErrors((e) => ({ ...e, specialtyCode: undefined }))
  }

  const submit = async () => {
    const e = {}
    if (!form.specialtyCode) e.specialtyCode = te('specialtyRequired')
    if (!form.name.trim()) e.name = te('nameRequired')
    setErrors(e)
    if (Object.keys(e).filter((k) => e[k]).length) return
    const typed = form.name.trim()
    const other = locale === 'ar' ? 'en' : 'ar'
    // The other language keeps the stored name (edit) or follows the specialty (add).
    const name = edit ? { ...row.name, [locale]: typed } : typed === prefill(form.specialtyCode) ? null : { [locale]: typed, [other]: prefill(form.specialtyCode, other) }
    const body = {
      ...(edit ? { id: row.id } : { branchId: branch.id, onNabdi: form.onNabdi }),
      specialtyCode: form.specialtyCode,
      ...(name ? { name } : {}),
      doctorIds: form.doctorIds,
    }
    const branchName = pick(branch?.name, locale)
    const res = await run('clinic-save', body, {
      success: edit ? [ts('toasts.saved.title'), typed] : [ts('toasts.clinic.title'), ts('toasts.clinic.body', { clinic: typed, branch: branchName })],
    })
    if (res) onOpenChange?.(false)
  }

  const err = (k) =>
    errors[k] ? (
      <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
        {errors[k]}
      </span>
    ) : null
  // Keep the clinic's current doctors listed even if they work in another branch too.
  const doctorOptions = doctors.map((d) => ({ value: d.id, label: pick(d.name, locale) }))

  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? t('editTitle') : t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{pick(branch?.name, locale)}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="clinic-specialty" data-invalid={errors.specialtyCode ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-spec`}>{t('specialty')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-spec`}
              title={t('specialty')}
              aria-label={t('specialty')}
              placeholder={t('specialtyPlaceholder')}
              value={form.specialtyCode || undefined}
              onValueChange={pickSpecialty}
              disabled={off}
              invalid={Boolean(errors.specialtyCode)}
              options={SPECIALTIES.map((s) => ({ value: s.code, label: pick(s.name, locale) }))}
            />
            <FieldDescription className="type-caption">{t('specialtyHelp', { count: specialtyCount })}</FieldDescription>
            {err('specialtyCode')}
          </Field>
          <Field data-tour="clinic-name" data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('name')}</FieldLabel>
            <Input
              id={`${uid}-name`}
              value={form.name}
              maxLength={80}
              disabled={off}
              onChange={(e) => {
                setForm((f) => ({ ...f, name: e.target.value, nameTouched: true }))
                setErrors((x) => ({ ...x, name: undefined }))
              }}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? `${uid}-name-err` : undefined}
            />
            {err('name')}
          </Field>
          <Field data-tour="clinic-doctors">
            <FieldLabel id={`${uid}-docs-label`}>{t('doctors')}</FieldLabel>
            <MultiSelect
              id={`${uid}-docs`}
              aria-labelledby={`${uid}-docs-label`}
              options={doctorOptions}
              value={form.doctorIds}
              onChange={(v) => setForm((f) => ({ ...f, doctorIds: v }))}
              disabled={off}
              labels={{ placeholder: t('doctorsPlaceholder'), search: t('doctorsSearch'), empty: t('doctorsEmpty') }}
            />
            <FieldDescription className="type-caption">{t('doctorsHelp')}</FieldDescription>
          </Field>
          {!edit && (
            <FieldSet className="gap-3">
              <FieldLegend>{t('visibility.title')}</FieldLegend>
              <ChoiceRow
                label={t('visibility.label')}
                description={t('visibility.desc')}
                checked={form.onNabdi}
                disabled={off}
                onCheckedChange={(v) => setForm((f) => ({ ...f, onNabdi: v === true }))}
              />
            </FieldSet>
          )}
          <Alert variant="info">
            <AlertTitle className="whitespace-normal">{t('note')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <ReadOnlyTip reason={readOnly ? ts('readOnlyTip') : null} label={edit ? t('editSubmit') : t('submit')} className="*:w-full">
            <Button data-tour="clinic-submit" onClick={submit} disabled={off} loading={pending}>
              {edit ? t('editSubmit') : t('submit')}
            </Button>
          </ReadOnlyTip>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
