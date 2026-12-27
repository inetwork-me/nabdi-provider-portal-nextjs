'use client'

// Dialog · Special hours (AR 2013:4784 / EN 2016:17578; map §3.6). Dialog default 512 (Bottom Sheet below md):
// title = the period name («ساعات رمضان»; a new period «ساعات خاصة»), «تطبّق على فرع العزيزية بس»,
// From / To Hijri Date Fields, Opens / Closes time Selects (a close at or before the open = next day: 8 PM → 2 AM),
// «السعة بالساعة» Input, Checkbox «نفس الساعات كل أيام الأسبوع». «إلغاء» · «احفظ» → save-special-hours → toast T1.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { CAPACITY_RANGE, timeOptions } from '@/lib/domain/availability'
import { useModuleAction } from '@/hooks/use-module-action'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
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
import { DateRangeField } from '@/components/portal/schedule/shared/date-range-field'
import { branchShort, timeLabel } from './format'

const OPTIONS = timeOptions({ overnight: true })

/** period: the row to edit, or {} for a new one; null = closed. today: ISO. */
export function SpecialHoursDialog({ period, onOpenChange, branch, today }) {
  const locale = useLocale()
  const t = useTranslations('schedule.dialogs.specialHours')
  const tw = useTranslations('schedule.workingDays')
  const tt = useTranslations('schedule.toasts.week')
  const { run, pending } = useModuleAction('schedule')
  const id = React.useId()
  const [form, setForm] = React.useState(null)
  const [shown, setShown] = React.useState(period)
  if (period && period !== shown) {
    setShown(period)
    setForm({
      from: period.from ?? today,
      to: period.to ?? period.from ?? today,
      opens: period.opens ?? '20:00',
      closes: period.closes ?? '02:00',
      capacity: String(period.capacityPerHour ?? 2),
      sameEveryDay: period.sameEveryDay !== false,
    })
  }
  const p = period ?? shown
  const f = form ?? {}
  const set = (patch) => setForm((x) => ({ ...x, ...patch }))
  const cap = Number(f.capacity)
  const capOk = Number.isInteger(cap) && cap >= CAPACITY_RANGE.min && cap <= CAPACITY_RANGE.max
  const ok = f.from && f.to && f.opens !== f.closes && capOk

  const save = async () => {
    if (!ok) return
    const res = await run(
      'save-special-hours',
      { id: p?.id, branchId: branch?.id, from: f.from, to: f.to, opens: f.opens, closes: f.closes, capacityPerHour: cap, sameEveryDay: f.sameEveryDay },
      { success: [tt('hours'), tt('hoursBody')] },
    )
    if (res) onOpenChange(false)
  }
  const options = OPTIONS.map((v) => ({ value: v, label: timeLabel(v, locale) }))

  return (
    <ResponsiveDialog open={Boolean(period)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{p?.name ? pick(p.name, locale) : t('newTitle')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { branch: branchShort(branch, locale) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <DateRangeField
            idPrefix={`${id}-range`}
            from={f.from}
            to={f.to}
            today={today}
            onChange={(r) => set(r)}
            labels={{ from: t('from'), to: t('to') }}
          />
          <div data-tour="special-times" className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor={`${id}-opens`}>{t('opens')}</FieldLabel>
              <ResponsiveSelect id={`${id}-opens`} value={f.opens} onValueChange={(v) => set({ opens: v })} options={options} title={t('opens')} aria-label={t('opens')} />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-closes`}>{t('closes')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-closes`}
                value={f.closes}
                onValueChange={(v) => set({ closes: v })}
                options={options}
                invalid={f.opens === f.closes}
                title={t('closes')}
                aria-label={t('closes')}
              />
            </Field>
          </div>
          <Field data-invalid={!capOk || undefined}>
            <FieldLabel htmlFor={`${id}-cap`}>{t('capacity')}</FieldLabel>
            <Input
              id={`${id}-cap`}
              inputMode="numeric"
              autoComplete="off"
              className="tabular-nums"
              value={f.capacity ?? ''}
              onChange={(e) => set({ capacity: e.target.value.replace(/[^\d]/g, '').slice(0, 2) })}
              aria-invalid={!capOk || undefined}
              aria-describedby={!capOk ? `${id}-cap-err` : undefined}
            />
            {!capOk && (
              <span id={`${id}-cap-err`} role="alert" className="type-caption text-destructive">
                {tw('invalidCapacity', { min: String(CAPACITY_RANGE.min), max: String(CAPACITY_RANGE.max) })}
              </span>
            )}
          </Field>
          <ChoiceRow control="checkbox" label={t('sameEveryDay')} checked={Boolean(f.sameEveryDay)} onCheckedChange={(v) => set({ sameEveryDay: v === true })} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="special-save" onClick={save} disabled={!ok || pending} loading={pending}>
            {t('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
