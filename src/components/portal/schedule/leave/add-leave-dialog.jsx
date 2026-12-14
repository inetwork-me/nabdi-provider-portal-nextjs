'use client'

// Add leave (AR 2015:4997 / EN 2016:17886; WAVE3_MAP §3.9, §5.4). Dialog 512: «أضف إجازة» · «نشيك على المواعيد
// المتأثرة قبل الحفظ». Fields: Staff Select (admin: anyone at the branch; request-only roles: locked to themselves,
// with a hint), Leave type Select, From / To (shared Hijri DateRangeField), Note Textarea.
// Live check (leave-impact): success Alert «ما فيه مواعيد متأثرة بهالفترة.» or a warning Alert with the count
// (inferred copy). Footer «إلغاء» · «احفظ الإجازة». POST add-leave:
//   admin, 0 affected → approved; toast T9 «انضافت الإجازة» / «<name> · <period>»;
//   admin, affected → saved pending, then Review leave opens for it (onReview) so the admin picks what happens;
//   request-only → pending; toast «انرسل طلب الإجازة» (inferred).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { LEAVE_TYPES } from '@/lib/domain/leave'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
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

/**
 * <AddLeaveDialog open onOpenChange staff={[person]} me={person} requestOnly presetStaffId today onReview(row) />
 */
export function AddLeaveDialog({ open, onOpenChange, staff = [], me, requestOnly, presetStaffId, today, onReview }) {
  const t = useTranslations('schedule.dialogs.addLeave')
  const tt = useTranslations('schedule.toasts.leave')
  const tType = useTranslations('schedule.leaveType')
  const f = useLeaveFormat()
  const { run, check, pending } = useModuleAction('schedule')
  const id = React.useId()
  const initial = React.useCallback(() => ({ staffId: requestOnly ? (me?.id ?? '') : (presetStaffId ?? ''), type: 'annual', from: undefined, to: undefined, note: '' }), [requestOnly, me, presetStaffId])
  const [form, setForm] = React.useState(initial)
  const [checked, setChecked] = React.useState({ key: null, count: null }) // the last live check
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setForm(initial())
    }
  }
  const set = (patch) => setForm((x) => ({ ...x, ...patch }))
  const people = requestOnly ? [me].filter(Boolean) : staff
  const options = people.map((p) => ({ value: p.id, label: f.name(p) }))
  const person = people.find((p) => p.id === form.staffId)

  const { staffId, from, to } = form
  const key = open && staffId && from ? `${staffId}|${from}|${to ?? from}` : null
  React.useEffect(() => {
    if (!key) return
    let live = true
    check('leave-impact', { staffId, from, to: to ?? from })
      .then((res) => live && setChecked({ key, count: res.count }))
      .catch(() => live && setChecked({ key, count: null }))
    return () => {
      live = false
    }
  }, [key, staffId, from, to, check])
  const impact = !key ? null : checked.key === key ? (checked.count == null ? null : { count: checked.count }) : 'checking'

  const ready = Boolean(form.staffId && form.type && form.from)
  const save = async () => {
    const to = form.to ?? form.from
    const period = f.period(form.from, to)
    const res = await run(
      'add-leave',
      { staffId: form.staffId, type: form.type, from: form.from, to, note: form.note.trim() || undefined },
      {
        success: (r) => (requestOnly ? [tt('requested'), tt('requestedBody', { period })] : [tt('added'), tt('addedBody', { name: f.name(person), period })]),
      },
    )
    if (!res) return
    onOpenChange?.(false)
    if (!requestOnly && res.leave?.status === 'pending' && res.affectedCount > 0) onReview?.({ ...res.leave, staff: person })
  }

  const count = typeof impact === 'object' && impact ? impact.count : null

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field>
            <FieldLabel htmlFor={`${id}-staff`}>{t('staff')}</FieldLabel>
            <ResponsiveSelect id={`${id}-staff`} value={form.staffId || undefined} onValueChange={(v) => set({ staffId: v })} options={options} placeholder={t('staffPlaceholder')} title={t('staff')} disabled={requestOnly} className="w-full" />
            {requestOnly ? <FieldDescription>{t('selfOnly')}</FieldDescription> : null}
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-type`}>{t('type')}</FieldLabel>
            <ResponsiveSelect id={`${id}-type`} value={form.type} onValueChange={(v) => set({ type: v })} options={LEAVE_TYPES.map((k) => ({ value: k, label: tType(k) }))} title={t('type')} className="w-full" />
          </Field>
          <DateRangeField idPrefix={`${id}-range`} from={form.from} to={form.to} onChange={(r) => set(r)} labels={{ from: t('from'), to: t('to') }} minDate={today} today={today} />
          <Field>
            <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
            <Textarea id={`${id}-note`} value={form.note} onChange={(e) => set({ note: e.target.value })} maxLength={500} rows={3} />
          </Field>
          {impact === 'checking' ? (
            <p role="status" className="type-caption text-muted-foreground">
              {t('checking')}
            </p>
          ) : count === 0 ? (
            <Alert variant="success">
              <AlertDescription>{t('noneAffected')}</AlertDescription>
            </Alert>
          ) : count > 0 ? (
            <Alert variant="warning">
              <AlertDescription>{t(requestOnly ? 'affectedSelf' : 'affectedAdmin', { count: f.count('bookings', count) })}</AlertDescription>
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
