'use client'

// Decline request (31:10476 / EN 35:24642; WAVE2_MAP §3.1). ResponsiveDialog: title, description, RadioGroup reason
// (no-slot default), Textarea note, footer «تراجع» outline · «ارفض الطلب» destructive (primary rightmost in AR).
// Copy follows the patient's gender (Lama: «بلّغها», «للمريضة»). On confirm: POST decline → toast info → refresh.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { DECLINE_REASONS } from '@/lib/domain/bookings'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel, FieldSet, FieldLegend } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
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
import { nameOf, sexOf } from './format'

/** <DeclineDialog request={row | null} onOpenChange onDone /> — open while `request` is set. */
export function DeclineDialog({ request, onOpenChange, onDone }) {
  const t = useTranslations('bookings.dialogs.decline')
  const tt = useTranslations('bookings.toasts.bookings')
  const locale = useLocale()
  const { run, pending } = useBookingAction()
  const [reason, setReason] = React.useState('no-slot')
  const [note, setNote] = React.useState('')
  const id = React.useId()
  // Keep the last request while the close animation runs.
  const [shown, setShown] = React.useState(request)
  if (request && request !== shown) setShown(request)
  const r = request ?? shown
  const sex = sexOf(r?.patient)
  const name = nameOf(r?.patient, locale)

  const close = (open) => {
    if (!open) {
      setReason('no-slot')
      setNote('')
    }
    onOpenChange?.(open)
  }
  const confirm = async () => {
    const res = await run('decline', { id: r.id, reason, note: note.trim() || undefined }, { success: [tt('declined'), tt('declinedBody', { sex })], tone: 'info' })
    if (res) {
      close(false)
      onDone?.(r.id)
    }
  }

  return (
    <ResponsiveDialog open={Boolean(request)} onOpenChange={close}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { sex })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-5">
          <FieldSet data-tour="decline-reasons">
            <FieldLegend variant="label">{t('reason')}</FieldLegend>
            <RadioGroup value={reason} onValueChange={setReason}>
              {DECLINE_REASONS.map((k) => (
                <div key={k} className="flex min-h-8 items-center gap-3">
                  <RadioGroupItem id={`${id}-${k}`} value={k} />
                  <Label htmlFor={`${id}-${k}`} className="cursor-pointer type-body-sm">
                    {t(`reasons.${k}`)}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </FieldSet>
          <Field>
            <FieldLabel htmlFor={`${id}-note`}>{t('note', { sex })}</FieldLabel>
            <Textarea id={`${id}-note`} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('placeholder', { sex })} maxLength={500} rows={3} />
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" onClick={confirm} loading={pending} data-tour="decline-confirm">
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
