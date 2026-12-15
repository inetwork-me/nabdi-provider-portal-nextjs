'use client'

// Dialog · Clinic slot length (AR 2013:4936 / EN 2016:17666; map §3.7). Dialog sm 400 (Bottom Sheet below md):
// «مدة موعد العيادة» · «تغلب المدة العامة للفرع» · Clinic Select · Slot length Select (RULE_OPTIONS.clinicSlotMin).
// «إلغاء» · «احفظ» → save-clinic-slot → toast T3 «انحفظت القواعد» / branch. Edit locks the clinic.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { RULE_OPTIONS } from '@/lib/domain/availability'
import { useModuleAction } from '@/hooks/use-module-action'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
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
import { branchShort, count } from '../hours/format'

/** target: null | { clinicId?, slotMin? } (no clinicId = add). clinics: branch clinics; taken: overridden clinic ids. */
export function ClinicSlotDialog({ target, onOpenChange, clinics = [], taken = [], branch }) {
  const locale = useLocale()
  const t = useTranslations('schedule.dialogs.clinicSlot')
  const to = useTranslations('schedule.rules.options')
  const tt = useTranslations('schedule.toasts.week')
  const { run, pending } = useModuleAction('schedule')
  const id = React.useId()
  const [shown, setShown] = React.useState(target)
  const [clinicId, setClinicId] = React.useState('')
  const [slotMin, setSlotMin] = React.useState('40')
  if (target && target !== shown) {
    setShown(target)
    setClinicId(target.clinicId ?? '')
    setSlotMin(String(target.slotMin ?? 40))
  }
  const edit = Boolean((target ?? shown)?.clinicId)
  const options = clinics.filter((c) => edit || !taken.includes(c.id)).map((c) => ({ value: c.id, label: pick(c.name, locale) }))

  const save = async () => {
    const res = await run('save-clinic-slot', { branchId: branch?.id, clinicId, slotMin: Number(slotMin) }, { success: [tt('rules'), branchShort(branch, locale)] })
    if (res) onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={Boolean(target)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-tour="slot-clinic">
            <FieldLabel htmlFor={`${id}-clinic`}>{t('clinic')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-clinic`}
              value={clinicId || undefined}
              onValueChange={setClinicId}
              options={options}
              placeholder={t('clinicPlaceholder')}
              title={t('clinic')}
              aria-label={t('clinic')}
              disabled={edit}
            />
          </Field>
          <Field data-tour="slot-length">
            <FieldLabel htmlFor={`${id}-slot`}>{t('slotMin')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-slot`}
              value={slotMin}
              onValueChange={setSlotMin}
              options={RULE_OPTIONS.clinicSlotMin.map((n) => ({ value: String(n), label: to('minutes', count(n)) }))}
              title={t('slotMin')}
              aria-label={t('slotMin')}
            />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="slot-save" onClick={save} disabled={pending || !clinicId} loading={pending}>
            {t('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
