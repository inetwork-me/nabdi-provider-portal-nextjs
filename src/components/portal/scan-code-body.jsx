'use client'

// Scan-or-type code body (Check-in dialog 31:11085, Open-case dialog 38:19609; WAVE2_MAP §3, §8.4). Used inside a
// ResponsiveDialog body by builders A (check-in) and C (open case). No camera in v1: the scan area is a placeholder.
//   muted rounded box · `scan-barcode` 48 primary · Body sm muted «وجّه الكاميرا على الرمز» (prop `scanHint`)
//   FieldSeparator «أو» / or
//   Field: Label «رمز الحجز (6 أرقام)» (prop `label`) + DS OtpField (6, LTR) + FieldError when `error` is set.
// Controlled: value / onChange(value) / onComplete(value). The caller owns the copy (word for word per dialog).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Field, FieldError, FieldLabel, FieldSeparator } from '@/components/ui/field'
import { OtpField } from '@/components/nabdi/otp-field'

/**
 * <ScanCodeBody scanHint={t('dialogs.checkIn.scan')} label={t('dialogs.checkIn.codeLabel')} value={code}
 *   onChange={setCode} error={errorText} />
 * scanHint defaults to «وجّه الكاميرا على الرمز» / Point the camera at the code (bookings.scan.hint).
 */
export function ScanCodeBody({ scanHint, label, value, onChange, onComplete, error, disabled, autoFocus = true, className }) {
  const t = useTranslations('bookings.scan')
  const id = React.useId()
  const errId = `${id}-err`
  return (
    <div data-slot="scan-code-body" className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-col items-center justify-center gap-3 rounded-lg bg-muted px-4 py-8 text-center">
        <Icon name="scan-barcode" size={48} className="text-primary" aria-hidden="true" />
        <p className="type-body-sm text-muted-foreground">{scanHint ?? t('hint')}</p>
      </div>
      <FieldSeparator>{t('or')}</FieldSeparator>
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel id={`${id}-label`} className="justify-center text-center">{label ?? t('codeLabel')}</FieldLabel>
        <OtpField
          length={6}
          value={value}
          onChange={onChange}
          onComplete={onComplete}
          invalid={Boolean(error)}
          disabled={disabled}
          autoFocus={autoFocus}
          aria-labelledby={`${id}-label`}
          aria-describedby={error ? errId : undefined}
          className="justify-center"
        />
        {error ? <FieldError id={errId}>{error}</FieldError> : null}
      </Field>
    </div>
  )
}
