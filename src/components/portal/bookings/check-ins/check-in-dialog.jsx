'use client'

// Check in (31:11085 / EN 35:24949; WAVE2_MAP §3.1). ResponsiveDialog: ScanCodeBody (scan placeholder · «أو» · OTP 6),
// footer «تراجع» · «سجّل الحضور». From a card / the detail page the booking id is sent with the code; outside
// production the code is prefilled from `demoCode` (map UNSURE: the design always shows the code step).
// From the action bar (no booking) the code alone finds today's booking. Wrong code → inline error, dialog stays.
// Success → toast «سجّلنا حضور هند الغامدي» «صارت في قائمة الانتظار عند د. ريم.» → refresh (card moves to Waiting).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Button } from '@/components/ui/button'
import { notify } from '@/components/nabdi/notify'
import { ScanCodeBody } from '@/components/portal/scan-code-body'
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
import { doctorShort, nameOf, sexOf } from '../requests/format'

/**
 * <CheckInDialog open onOpenChange booking? lookup? />
 * booking: the joined booking (card / detail) → prefilled demoCode + id. lookup(id) → joined booking for the toast
 * when the dialog was opened without one.
 */
export function CheckInDialog({ open, onOpenChange, booking, lookup }) {
  const t = useTranslations('bookings.dialogs.checkIn')
  const tt = useTranslations('bookings.toasts.bookings')
  const locale = useLocale()
  const { run, pending, errorText } = useBookingAction()
  const [code, setCode] = React.useState('')
  const [error, setError] = React.useState(null)
  const [seeded, setSeeded] = React.useState(null)
  // Prefill once per opening (derived during render).
  const key = open ? (booking?.id ?? 'bar') : null
  if (key !== seeded) {
    setSeeded(key)
    setCode(open ? (booking?.demoCode ?? '') : '')
    setError(null)
  }

  const submit = async (value = code) => {
    if (!/^\d{6}$/.test(value) || pending) return
    setError(null)
    try {
      const res = await run('check-in', booking ? { code: value, id: booking.id } : { code: value }, { silent: true })
      const b = booking ?? lookup?.(res.booking?.id)
      const sex = sexOf(b?.patient)
      if (b) {
        notify.success(tt('checkedIn', { name: nameOf(b.patient, locale) }), {
          description: tt('checkedInBody', { sex, doctor: doctorShort(b.doctor, locale) }),
        })
      }
      onOpenChange?.(false)
    } catch (e) {
      setError(errorText(e.code === 'invalidBody' ? 'wrongCode' : e.code))
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="xs">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <form
            id="check-in-form"
            data-tour="checkin-code"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <ScanCodeBody
              value={code}
              onChange={(v) => {
                setCode(v)
                if (error) setError(null)
              }}
              error={error}
              disabled={pending}
            />
          </form>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" data-tour="checkin-back" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="checkin-confirm" type="submit" form="check-in-form" disabled={!/^\d{6}$/.test(code)} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
