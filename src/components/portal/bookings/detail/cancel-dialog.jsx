'use client'

// Cancel booking (31:10986 / EN 35:24925; WAVE2_MAP §3.1). AlertDialog destructive: «لا، خلّه» · «إيه، ألغِ الحجز».
// → status cancelled, toast warning «انلغى الحجز» «بلّغنا المريض وانفتح الوقت.»; the caller stays on its page.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useBookingAction } from '@/hooks/use-booking-action'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { hijriDay, nameOf, sexOf, useBookingFormat } from '../requests/format'

/** <CancelDialog booking={joined | null} onOpenChange /> */
export function CancelDialog({ booking, onOpenChange }) {
  const t = useTranslations('bookings.dialogs.cancel')
  const tt = useTranslations('bookings.toasts.bookings')
  const f = useBookingFormat()
  const { run, pending } = useBookingAction()
  const [shown, setShown] = React.useState(booking)
  if (booking && booking !== shown) setShown(booking)
  const b = booking ?? shown
  // As drawn: «4 رجب 2:00 م» / "4 Rajab, 2:00 PM" (no weekday).
  const whenShort = (iso) => `${hijriDay(iso, f.locale, { weekday: false })}${f.locale === 'ar' ? ' ' : ', '}${f.time(iso)}`

  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('cancel', { id: b.id }, { success: [tt('cancelled'), tt('cancelledBody')], tone: 'warning' })
    if (res) onOpenChange?.(false)
  }

  return (
    <AlertDialog open={Boolean(booking)} onOpenChange={onOpenChange}>
      <AlertDialogContent size="md" tone="destructive">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title', { name: nameOf(b?.patient, f.locale) })}</AlertDialogTitle>
          <AlertDialogDescription>{b ? t('description', { sex: sexOf(b.patient), when: whenShort(b.startsAt) }) : null}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('keep')}</AlertDialogCancel>
          <AlertDialogAction data-tour="cancel-confirm" onClick={confirm} disabled={pending}>
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
