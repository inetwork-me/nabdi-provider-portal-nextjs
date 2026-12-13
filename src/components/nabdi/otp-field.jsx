'use client'

import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'

/**
 * OTP Field — the Nabdi 6-digit code (Figma Input OTP 10:219) as one control.
 * Used for: check-in by patient code, the visit code the patient confirms, bank-change OTP.
 * Always LTR (Latin digits) also in Arabic; paste fills all slots; auto-advance.
 * invalid → every slot destructive (pair with a Field error text and aria-describedby).
 * Pass an aria-label (or aria-labelledby from a Field label): the slots are one input for screen readers.
 */
export function OtpField({ length = 6, value, onChange, onComplete, invalid = false, disabled, demoActive, className, ...props }) {
  return (
    <InputOTP
      maxLength={length}
      value={value}
      onChange={onChange ?? (() => {})}
      onComplete={onComplete}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      containerClassName={className}
      {...props}
    >
      <InputOTPGroup>
        {Array.from({ length }, (_, i) => (
          <InputOTPSlot key={i} index={i} data-demo={demoActive === i ? 'focus' : undefined} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
