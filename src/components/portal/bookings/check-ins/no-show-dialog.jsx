'use client'

// No-show (31:11224 / EN 35:25000; WAVE2_MAP §3.1). AlertDialog (no ×), primary (not destructive) «إيه، سجّله لم يحضر».
// Opened from «لم يحضر» on a late Expected card (only 15 min after the slot). → toast warning, card leaves the board.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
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
import { nameOf, sexOf, useBookingFormat } from '../requests/format'

/** <NoShowDialog booking={card | null} lateMin onOpenChange /> */
export function NoShowDialog({ booking, lateMin = 0, onOpenChange }) {
  const t = useTranslations('bookings.dialogs.noShow')
  const tt = useTranslations('bookings.toasts.bookings')
  const locale = useLocale()
  const f = useBookingFormat()
  const { run, pending } = useBookingAction()
  const [shown, setShown] = React.useState(booking)
  if (booking && booking !== shown) setShown(booking)
  const b = booking ?? shown
  const sex = sexOf(b?.patient)

  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('no-show', { id: b.id }, { success: [tt('noShow', { sex }), tt('noShowBody', { sex })], tone: 'warning' })
    if (res) onOpenChange?.(false)
  }

  return (
    <AlertDialog open={Boolean(booking)} onOpenChange={onOpenChange}>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title', { name: nameOf(b?.patient, locale) })}</AlertDialogTitle>
          <AlertDialogDescription>{t('description', { sex, time: f.minutes(lateMin) })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('keep', { sex })}</AlertDialogCancel>
          <AlertDialogAction data-tour="noshow-confirm" onClick={confirm} disabled={pending}>
            {t('confirm', { sex })}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
