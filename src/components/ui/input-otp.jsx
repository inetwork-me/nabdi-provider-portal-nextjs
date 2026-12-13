'use client'

import * as React from 'react'
import { OTPInput, OTPInputContext, REGEXP_ONLY_DIGITS } from 'input-otp'
import { cn } from '@/lib/utils'

/**
 * Input OTP (Figma 10:219) — shadcn input-otp. States: Empty 10:175 · Typing 10:182 · Filled 10:193 · Invalid 10:206.
 * Always LTR (also inside Arabic): the root forces dir="ltr". Slots 44×48 (w-11 h-12) rounded-md bg-card border-input,
 * digit Heading 4 foreground, Latin digits. Active slot: border-ring + Focus/Ring (3 px ring/50) + 1×20 caret.
 * Invalid: aria-invalid on <InputOTP> → every slot border-destructive (active slot ring destructive/25).
 * Auto-advance and paste (fills all slots) come from input-otp. Digits only by default.
 * data-demo="focus" on a slot forces the active look for the DS showcase.
 * SSR: input-otp's hidden input gets client-only inline styles (password-manager badge handling), which breaks
 * hydration; until mounted we render the same slot row with the value (no input), then swap in the real control.
 */
const noop = () => () => {}
const useMounted = () => React.useSyncExternalStore(noop, () => true, () => false)

/** Arabic-Indic (٠–٩) and Persian (۰–۹) digits → Latin, so a code typed on an Arabic keyboard isn't lost. */
export const toLatinDigits = (v) =>
  String(v ?? '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
const DIGITS_ANY = '^[0-9\\u0660-\\u0669\\u06F0-\\u06F9]+$'

function InputOTP({ className, containerClassName, pattern = DIGITS_ANY, onChange, ...props }) {
  const invalid = props['aria-invalid'] === true || props['aria-invalid'] === 'true'
  const mounted = useMounted()
  const container = cn(
    'flex items-center gap-2 has-disabled:opacity-50',
    invalid && '[&_[data-slot=input-otp-slot]]:border-destructive [&_[data-slot=input-otp-slot][data-active=true]]:ring-destructive/25',
    containerClassName,
  )
  if (!mounted) {
    const v = String(props.value ?? '')
    const slots = Array.from({ length: props.maxLength ?? 6 }, (_, i) => ({ char: v[i] ?? null, hasFakeCaret: false, isActive: false }))
    return (
      <OTPInputContext.Provider value={{ slots, isFocused: false, isHovering: false }}>
        <div data-slot="input-otp" dir="ltr" className={cn(container, props.disabled && 'opacity-50')}>
          {props.children}
        </div>
      </OTPInputContext.Provider>
    )
  }
  return (
    <OTPInput
      data-slot="input-otp"
      dir="ltr"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern={pattern}
      containerClassName={container}
      className={cn('disabled:cursor-not-allowed', className)}
      pasteTransformer={toLatinDigits}
      {...props}
      onChange={(v) => onChange?.(toLatinDigits(v))}
    />
  )
}

function InputOTPGroup({ className, ...props }) {
  // dir="ltr" on the row itself: OTPInput's dir lands on its hidden input, so without this the boxes reverse in Arabic.
  return <div data-slot="input-otp-group" dir="ltr" className={cn('flex items-center gap-2', className)} {...props} />
}

function InputOTPSlot({ index, className, ...props }) {
  const ctx = React.useContext(OTPInputContext)
  const { char, hasFakeCaret, isActive } = ctx?.slots?.[index] ?? {}
  return (
    <div
      data-slot="input-otp-slot"
      data-active={isActive || undefined}
      className={cn(
        'relative flex h-12 w-11 items-center justify-center rounded-md border border-input bg-card type-h4 tabular-nums text-foreground shadow-xs',
        'transition-[border-color,box-shadow] outline-none',
        'data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-[3px] data-[active=true]:ring-ring/50',
        'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        className,
      )}
      {...props}
    >
      {char}
      {(hasFakeCaret || props['data-demo'] === 'focus') && !char && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
          <div className="h-5 w-px animate-caret-blink bg-foreground" />
        </div>
      )}
    </div>
  )
}

function InputOTPSeparator(props) {
  return (
    <div data-slot="input-otp-separator" role="separator" className="text-muted-foreground" {...props}>
      –
    </div>
  )
}

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator, REGEXP_ONLY_DIGITS }
