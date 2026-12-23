'use client'

// v1.3 «تسحب الاقتراح؟» (A 114:29159 / EN 120:31125; sheet 115:31042 / 120:33407). Title, description, footer «لا، خلّه»
// Outline + «إيه، اسحبه» Default primary (not destructive, as drawn). Dialog at ≥1024, Bottom Sheet below.
// POST bookings/withdraw-offer → toast «سحبنا الاقتراح» (info) → the booking is back at its time.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Button } from '@/components/ui/button'
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { sexOf } from '../requests/format'
import { firstOf, useOfferFormat } from './offer-format'
import { useOfferToast } from './offer-toasts'
import { useOfferDesktop } from './cancel-options-dialog'

/** <WithdrawOfferAlert booking={joined | null} onOpenChange /> */
export function WithdrawOfferAlert({ booking, onOpenChange }) {
  const t = useTranslations('bookings.offers.withdraw')
  const f = useOfferFormat()
  const desktop = useOfferDesktop()
  const { run, pending } = useBookingAction()
  const toast = useOfferToast()
  const [shown, setShown] = React.useState(booking)
  if (booking && booking !== shown) setShown(booking)
  const b = booking ?? shown

  const confirm = async () => {
    const res = await run('withdraw-offer', { id: b.id })
    if (res) {
      toast(res, b)
      onOpenChange?.(false)
    }
  }

  return (
    <ResponsiveDialog mode={desktop ? 'desktop' : 'mobile'} open={Boolean(booking)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{b ? t('desc', { first: firstOf(b.patient, f.locale), sex: sexOf(b.patient), when: f.whenLong(b.startsAt) }) : null}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('keep')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="offer-withdraw-confirm" onClick={confirm} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
