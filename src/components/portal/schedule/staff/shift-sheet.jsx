'use client'

// Sheet · Add / edit shift (AR 2013:3881 / EN 2016:17162; map §3.1, §5.2). Sheet 400 at the end side (Bottom Sheet
// below md): «أضف دوام» · «فرع العزيزية · حدّد الموظف واليوم والوقت». Staff Select · Day (Hijri Date Field) ·
// Shift type Radio (Morning · Evening (Saturday 4–10) · Custom) · From / To time Selects (editable for Custom only;
// presets fill them) · Checkbox «كرره كل أسبوع لين آخر رجب». A live dry run (save-shift check) shows the warning
// Alert «عنده دوام بفرع … نفس اليوم من 4:00 م…» when the staff works at another branch at the same time.
// Save: clean → toast T2 «انضاف الدوام»; with a conflict the shift is saved (acceptConflict) and onConflict opens
// Resolve conflict. Edit mode (chip click; not drawn → inferred): «عدّل الدوام», staff/day locked, no repeat,
// an outline «احذف الدوام».
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { presetFor, timeOptions, toMin } from '@/lib/domain/availability'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
import { Icon } from '@/components/icons'
import { branchShort, count, hijriDayLabel, timeLabel } from '../hours/format'

const TIMES = timeOptions()

/**
 * draft: null (closed) | { mode: 'add'|'edit', shiftId?, staffId?, date, kind?, from?, to? }.
 * staffOptions: [person]; branch: { id, name, short }; branches: all session branches (for the other branch name);
 * onConflict({ staff, date, shift, other, otherBranch }) after a save that clashes.
 */
export function ShiftSheet({ draft, onOpenChange, staffOptions = [], branch, branches = [], today, onConflict }) {
  const locale = useLocale()
  const t = useTranslations('schedule.dialogs.shift')
  const tt = useTranslations('schedule.toasts.week')
  const te = useTranslations('schedule.errors')
  const { run, check, pending, errorText } = useModuleAction('schedule')
  const id = React.useId()
  const [form, setForm] = React.useState(null)
  const [shown, setShown] = React.useState(draft)
  const [probe, setProbe] = React.useState({ conflicts: [], error: null })
  if (draft && draft !== shown) {
    setShown(draft)
    const kind = draft.kind ?? 'morning'
    const preset = presetFor(kind, draft.date) ?? { from: draft.from ?? '08:00', to: draft.to ?? '16:00' }
    setForm({
      staffId: draft.staffId ?? '',
      date: draft.date,
      kind,
      from: draft.from ?? preset.from,
      to: draft.to ?? preset.to,
      repeat: draft.mode !== 'edit',
    })
    setProbe({ conflicts: [], error: null })
  }
  const d = draft ?? shown
  const edit = d?.mode === 'edit'
  const f = form ?? {}
  const set = (patch) => setForm((x) => ({ ...x, ...patch }))
  const custom = f.kind === 'custom'
  const times = custom ? { from: f.from, to: f.to } : (presetFor(f.kind, f.date) ?? { from: f.from, to: f.to })
  const rangeOk = times.from && times.to && toMin(times.from) < toMin(times.to)

  const body = React.useMemo(
    () => ({ id: edit ? d?.shiftId : undefined, branchId: branch?.id, staffId: f.staffId, date: f.date, kind: f.kind, from: times.from, to: times.to, repeat: !edit && f.repeat }),
    [edit, d?.shiftId, branch?.id, f.staffId, f.date, f.kind, times.from, times.to, f.repeat],
  )

  // Live dry run: the in-sheet warning (other-branch shift) and closed / overlapping days.
  React.useEffect(() => {
    if (!draft || !body.staffId || !body.date || !rangeOk) return undefined
    let live = true
    const timer = setTimeout(() => {
      check('save-shift', { ...body, check: true })
        .then((r) => live && setProbe({ conflicts: r.conflicts ?? [], error: null }))
        .catch((e) => live && setProbe({ conflicts: [], error: e.code ?? 'server' }))
    }, 250)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [draft, body, rangeOk, check])

  const staff = staffOptions.find((p) => p.id === f.staffId)
  const first = probe.conflicts[0]
  const otherBranch = first ? branches.find((b) => b.id === first.other.branchId) : null
  const blocked = probe.error === 'closedDay' || probe.error === 'overlap'

  const save = async () => {
    if (!rangeOk || blocked || !f.staffId) return
    const name = pick(staff?.name, locale)
    const res = await run('save-shift', { ...body, acceptConflict: probe.conflicts.length > 0 }, {
      success: (r) => {
        if (r.conflicts?.length) return null
        if (edit) return [tt('shiftSaved'), tt('shiftBody', { name, day: hijriDayLabel(f.date, locale) })]
        return [
          tt('shift'),
          r.shifts.length > 1 ? tt('shiftRepeat', { name, ...count(r.shifts.length) }) : tt('shiftBody', { name, day: hijriDayLabel(f.date, locale) }),
        ]
      },
    })
    if (!res) return
    onOpenChange(false)
    const c = res.conflicts?.[0]
    if (c) {
      const shift = res.shifts.find((x) => x.id === c.shiftId) ?? res.shifts[0]
      onConflict?.({ staff, date: c.date, shift, other: c.other, otherBranch: branches.find((b) => b.id === c.other.branchId) ?? null })
    }
  }
  const remove = async () => {
    const res = await run('delete-shift', { id: d.shiftId, branchId: branch?.id }, { success: [tt('shiftDeleted'), tt('shiftBody', { name: pick(staff?.name, locale), day: hijriDayLabel(f.date, locale) })] })
    if (res) onOpenChange(false)
  }

  const range = (p) => (p ? t('range', { from: timeLabel(p.from, locale), to: timeLabel(p.to, locale) }) : '')
  const timeOpts = TIMES.map((v) => ({ value: v, label: timeLabel(v, locale) }))
  const month = f.date ? hijriMonthName(toHijri(f.date).month, locale) : ''

  return (
    <ResponsiveDialog kind="sheet" open={Boolean(draft)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? t('editTitle') : t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { branch: branchShort(branch, locale) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="shift-form">
          <Field>
            <FieldLabel htmlFor={`${id}-staff`}>{t('staff')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-staff`}
              value={f.staffId || undefined}
              onValueChange={(v) => set({ staffId: v })}
              options={staffOptions.map((p) => ({ value: p.id, label: pick(p.name, locale) }))}
              placeholder={t('staffPlaceholder')}
              title={t('staff')}
              aria-label={t('staff')}
              disabled={edit}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-day`}>{t('day')}</FieldLabel>
            <DateField id={`${id}-day`} value={f.date} onChange={(v) => set({ date: v })} today={today} disabled={edit} aria-label={t('day')} invalid={probe.error === 'closedDay'} />
            {f.date && <span className="type-caption text-muted-foreground">{hijriDayLabel(f.date, locale, { year: true })}</span>}
          </Field>
          <Field>
            <span id={`${id}-type`} className="type-label-sm text-foreground">
              {t('type')}
            </span>
            <RadioGroup
              aria-labelledby={`${id}-type`}
              value={f.kind}
              onValueChange={(v) => {
                const p = presetFor(v, f.date)
                set(p ? { kind: v, from: p.from, to: p.to } : { kind: v })
              }}
              // Figma 2013:3881: rows 32 apart at desktop; below lg the 42 px ChoiceRow keeps the touch target.
              className="gap-1"
            >
              <ChoiceRow control="radio" value="morning" className="lg:min-h-7" label={t('morning', { range: range(presetFor('morning', f.date)) })} />
              <ChoiceRow control="radio" value="evening" className="lg:min-h-7" label={t('evening', { range: range(presetFor('evening', f.date)) })} />
              <ChoiceRow control="radio" value="custom" className="lg:min-h-7" label={t('custom')} />
            </RadioGroup>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor={`${id}-from`}>{t('from')}</FieldLabel>
              <ResponsiveSelect id={`${id}-from`} value={times.from} onValueChange={(v) => set({ from: v })} options={timeOpts} disabled={!custom} invalid={!rangeOk} title={t('from')} aria-label={t('from')} />
            </Field>
            <Field>
              <FieldLabel htmlFor={`${id}-to`}>{t('to')}</FieldLabel>
              <ResponsiveSelect id={`${id}-to`} value={times.to} onValueChange={(v) => set({ to: v })} options={timeOpts} disabled={!custom} invalid={!rangeOk} title={t('to')} aria-label={t('to')} />
            </Field>
          </div>
          {!edit && <ChoiceRow control="checkbox" label={t('repeat', { month })} checked={Boolean(f.repeat)} onCheckedChange={(v) => set({ repeat: v === true })} />}
          {first && (
            <Alert variant="warning" live>
              <AlertTitle>
                {t('conflictWarning', { branch: branchShort(otherBranch, locale), time: timeLabel(first.other.from, locale) })}
              </AlertTitle>
            </Alert>
          )}
          {probe.error === 'closedDay' && (
            <Alert variant="destructive" live>
              <AlertTitle>{t('closedDay')}</AlertTitle>
            </Alert>
          )}
          {probe.error === 'overlap' && (
            <Alert variant="destructive" live>
              <AlertTitle>{te('overlap')}</AlertTitle>
            </Alert>
          )}
          {probe.error && !blocked && probe.error !== 'invalidBody' && (
            <Alert variant="destructive" live>
              <AlertTitle>{errorText(probe.error)}</AlertTitle>
            </Alert>
          )}
          {edit && (
            <div>
              <Button variant="outline" onClick={remove} disabled={pending} className="text-destructive hover:text-destructive">
                <Icon name="trash" size={16} />
                {t('delete')}
              </Button>
            </div>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button onClick={save} disabled={pending || !rangeOk || blocked || !f.staffId || !f.date} loading={pending}>
            {t('save')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
