'use client'

// Open case dialog (38:19609 / EN 41:25598, WAVE2_MAP §3.2). DS Dialog (Bottom Sheet below md):
//   Title «افتح حالة للمريض» · description «امسح رمز المريض من تطبيق نبضي …» · ScanCodeBody (patient code, 6 digits)
//   Footer «تراجع» (outline) · «افتح الحالة» (primary, rightmost in AR, last in EN).
// With a `bookingId` (e.g. «الحالة» on an in-session card) the case opens from that booking and the code is optional.
// On success → /bookings/cases/:id?opened=1; the case page shows the «انفتحت الحالة» toast (it knows the patient name).
// Flow `case-plan`, partial `open-case-only`: the receptionist can open a case too (server checks it).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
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

/** <OpenCaseDialog open onOpenChange bookingId? /> */
export function OpenCaseDialog({ open, onOpenChange, bookingId }) {
  const t = useTranslations('bookings.dialogs.openCase')
  const router = useRouter()
  const { run, pending, errorText } = useBookingAction()
  const [code, setCode] = React.useState('')
  const [error, setError] = React.useState(null)

  const handleOpenChange = (next) => {
    if (!next) {
      setCode('')
      setError(null)
    }
    onOpenChange?.(next)
  }

  const codeOk = /^\d{6}$/.test(code)
  const canSubmit = !pending && (codeOk || (bookingId && code.length === 0))

  const submit = async (value = code) => {
    const useCode = /^\d{6}$/.test(value)
    if (!useCode && !bookingId) return
    setError(null)
    try {
      const res = await run('case-open', useCode ? { code: value } : { bookingId }, { refresh: false, silent: true })
      const id = res?.case?.id
      if (!id) return
      handleOpenChange(false)
      router.push(`/bookings/cases/${id}${res.created ? '?opened=1' : ''}`)
    } catch (e) {
      if (e.code === 'wrongCode' || e.code === 'invalidBody') setError(errorText('wrongCode'))
      else setError(errorText(e.code))
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <form
            id="open-case-form"
            data-tour="opencase-code"
            onSubmit={(e) => {
              e.preventDefault()
              if (canSubmit) submit()
            }}
          >
            <ScanCodeBody
              scanHint={t('scan')}
              label={t('codeLabel')}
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
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="opencase-confirm" type="submit" form="open-case-form" disabled={!canSubmit} aria-busy={pending || undefined}>
            {pending ? <Spinner aria-hidden="true" /> : null}
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
