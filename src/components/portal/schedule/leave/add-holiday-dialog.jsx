'use client'

// Add holiday (AR 2013:4486 / EN 2016:17408; WAVE3_MAP §3.4, §5.4). Dialog 512: «أضف عطلة» · «الحجز يتقفل تلقائي في
// أيامها». Fields: name Input, From / To (shared Hijri DateRangeField), Branches Select («كل الفروع» or one branch),
// mode radio Choice Rows («مغلق» / «ساعات مختصرة»; Short hours shows «يفتح» / «يقفل» time Selects — not drawn,
// inferred), Checkbox «الطوارئ تبقى شغالة». Info Alert «فيه 12 موعد بهالأيام، …» computed live (holiday-impact).
// Footer «إلغاء» · «احفظ العطلة». POST add-holiday → toast T6 «انضافت العطلة» / «<name> · <period>» → refresh.
// Edit («عدّل» on a card, same dialog, prefilled): there is no update action in the contract, so it adds the edited
// holiday, then deletes the old one (reported as a contract gap).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { timeOptions } from '@/lib/domain/availability'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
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
import { DateRangeField } from '../shared/date-range-field'
import { useLeaveFormat } from './leave-format'

const TIMES = timeOptions()

/** <AddHolidayDialog open onOpenChange branches={[{ id, name }]} today holiday={row|null (edit)} /> */
export function AddHolidayDialog({ open, onOpenChange, branches = [], today, holiday = null }) {
  const t = useTranslations('schedule.dialogs.addHoliday')
  const tt = useTranslations('schedule.toasts.leave')
  const f = useLeaveFormat()
  const { run, check, pending } = useModuleAction('schedule')
  const id = React.useId()
  const initial = React.useCallback(
    () =>
      holiday
        ? {
            name: pick(holiday.name, f.locale),
            from: holiday.from,
            to: holiday.to ?? holiday.from,
            branch: holiday.branchIds === 'all' ? 'all' : holiday.branchIds[0],
            mode: holiday.mode,
            open: holiday.shortHours?.from ?? '09:00',
            close: holiday.shortHours?.to ?? '14:00',
            erOpen: Boolean(holiday.erOpen),
          }
        : { name: '', from: undefined, to: undefined, branch: 'all', mode: 'closed', open: '09:00', close: '14:00', erOpen: false },
    [holiday, f.locale],
  )
  const [form, setForm] = React.useState(initial)
  const [count, setCount] = React.useState(null)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initial())
      setCount(null)
    }
  }
  const set = (patch) => setForm((x) => ({ ...x, ...patch }))
  const branchIds = form.branch === 'all' ? 'all' : [form.branch]

  const { from, to, branch } = form
  React.useEffect(() => {
    if (!open || !from) return
    let live = true
    check('holiday-impact', { from, to: to ?? from, branchIds: branch === 'all' ? 'all' : [branch] })
      .then((res) => live && setCount(res.count))
      .catch(() => live && setCount(null))
    return () => {
      live = false
    }
  }, [open, from, to, branch, check])

  const shortOk = form.mode !== 'short' || form.open < form.close
  const ready = Boolean(form.name.trim() && form.from && shortOk)
  const save = async () => {
    const to = form.to ?? form.from
    const sameName = holiday && form.name.trim() === pick(holiday.name, f.locale)
    const body = {
      name: sameName ? holiday.name : form.name.trim(),
      from: form.from,
      to,
      branchIds,
      mode: form.mode,
      shortHours: form.mode === 'short' ? { from: form.open, to: form.close } : undefined,
      erOpen: form.erOpen,
    }
    const msg = [tt(holiday ? 'holidayEdited' : 'holiday'), tt('holidayBody', { name: form.name.trim(), period: f.period(form.from, to) })]
    // Edit = add the new row first (nothing is lost if it fails), then remove the old one.
    const res = await run('add-holiday', body, holiday ? { refresh: false } : { success: msg })
    if (!res) return
    if (holiday) await run('delete-holiday', { id: holiday.id }, { success: msg })
    onOpenChange?.(false)
  }

  const times = TIMES.map((x) => ({ value: x, label: f.clock(x) }))
  const branchOptions = [{ value: 'all', label: t('allBranches') }, ...branches.map((b) => ({ value: b.id, label: pick(b.name, f.locale) }))]

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{holiday ? t('editTitle') : t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field>
            <FieldLabel htmlFor={`${id}-name`}>{t('name')}</FieldLabel>
            <Input id={`${id}-name`} value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} />
          </Field>
          <DateRangeField idPrefix={`${id}-range`} from={form.from} to={form.to} onChange={(r) => set(r)} labels={{ from: t('from'), to: t('to') }} today={today} />
          <Field>
            <FieldLabel htmlFor={`${id}-branch`}>{t('branches')}</FieldLabel>
            <ResponsiveSelect id={`${id}-branch`} value={form.branch} onValueChange={(v) => set({ branch: v })} options={branchOptions} title={t('branches')} className="w-full" />
          </Field>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 type-label-sm text-foreground">{t('mode')}</legend>
            <RadioGroup value={form.mode} onValueChange={(v) => set({ mode: v })} className="gap-3">
              <ChoiceRow control="radio" value="closed" label={t('closed')} className="lg:min-h-0" />
              <ChoiceRow control="radio" value="short" label={t('short')} className="lg:min-h-0" />
            </RadioGroup>
          </fieldset>
          {form.mode === 'short' ? (
            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor={`${id}-opens`}>{t('opens')}</FieldLabel>
                <ResponsiveSelect id={`${id}-opens`} value={form.open} onValueChange={(v) => set({ open: v })} options={times} title={t('opens')} invalid={!shortOk} className="w-full" />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${id}-closes`}>{t('closes')}</FieldLabel>
                <ResponsiveSelect id={`${id}-closes`} value={form.close} onValueChange={(v) => set({ close: v })} options={times} title={t('closes')} invalid={!shortOk} className="w-full" />
              </Field>
            </div>
          ) : null}
          <ChoiceRow control="checkbox" checked={form.erOpen} onCheckedChange={(v) => set({ erOpen: v === true })} label={t('er')} className="lg:min-h-0" />
          {count != null ? (
            <Alert variant="info">
              <AlertDescription>{count > 0 ? t('impact', { count: f.count('bookings', count) }) : t('noImpact')}</AlertDescription>
            </Alert>
          ) : null}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={save} loading={pending} disabled={!ready}>
            {t('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
