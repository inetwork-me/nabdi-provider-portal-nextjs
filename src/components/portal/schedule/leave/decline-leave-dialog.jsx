'use client'

// Decline leave (AR 2013:4382 / EN 2016:17371; WAVE3_MAP §3.3). Dialog sm (400): «ترفض طلب الإجازة؟», description
// «نبلغ د. نوف بالسبب، وتقدر تقدّم طلب جديد» (follows the person), Reason Textarea (required, 3–500), footer «تراجع»
// (Outline) · «ارفض الطلب» (Destructive). POST decline-leave → toast T5 (info) «رفضت طلب الإجازة» / «بلّغنا د. نوف
// بالسبب» → refresh; the row reads «مرفوضة».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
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
import { shortName, staffSex, useLeaveFormat } from './leave-format'

/** <DeclineLeaveDialog leave={row | null} onOpenChange /> — open while `leave` is set. */
export function DeclineLeaveDialog({ leave, onOpenChange }) {
  const t = useTranslations('schedule.dialogs.declineLeave')
  const tt = useTranslations('schedule.toasts.leave')
  const f = useLeaveFormat()
  const { run, pending } = useModuleAction('schedule')
  const [reason, setReason] = React.useState('')
  const id = React.useId()
  const [shown, setShown] = React.useState(leave)
  if (leave && leave !== shown) setShown(leave)
  const lv = leave ?? shown
  const short = shortName(lv?.staff, f.locale)
  const valid = reason.trim().length >= 3

  const close = (open) => {
    if (!open) setReason('')
    onOpenChange?.(open)
  }
  const confirm = async () => {
    const res = await run('decline-leave', { id: lv.id, branchId: lv.branchId, reason: reason.trim() }, { success: [tt('declined'), tt('declinedBody', { name: short })], tone: 'info' })
    if (res) close(false)
  }

  return (
    <ResponsiveDialog open={Boolean(leave)} onOpenChange={close}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { name: short, sex: staffSex(lv?.staff) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-tour="decline-reason">
            <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
            <Textarea id={`${id}-reason`} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('placeholder')} maxLength={500} rows={4} className="min-h-24" aria-required="true" />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('back')}</Button>
          </ResponsiveDialogClose>
          <Button data-tour="decline-confirm" variant="destructive" onClick={confirm} loading={pending} disabled={!valid}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
