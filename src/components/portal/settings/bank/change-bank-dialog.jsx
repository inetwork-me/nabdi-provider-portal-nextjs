'use client'

// Dialog · Change bank «غيّر حساب التسويات» (AR 2029:8317 / EN 2031:28500; WAVE6_MAP §7.2, D12–D14, Q29–Q32).
// Opening sends the code to the owner (settings/bank-change step send-code); resend after 60 s. Fields: new IBAN (LTR,
// live bank name once it validates: SA + 22 digits + mod-97), holder (prefilled, must match the CR), bank letter
// (FileUpload dropzone, xl on phones; PDF / JPG / PNG ≤ 5 MB, metadata only), 6-digit code (OtpField). Warning: the current week's payday
// stays on the current account. «أرسل للتحقق» (disabled until 6 digits) → pending Nabdi check, toast bank (info).
// v1.1 #16 (C 2049:29308): code sent (countdown) · resend · wrong code (OTP invalid + tries left) · locked (OTP 50 %, disabled).
// Outside production the plumbing returns `demoCode`; it is shown under the code field (never prefilled).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { formatIban, normalizeIban, validateIban } from '@/lib/domain/iban'
import { LETTER_MAX_BYTES, LETTER_TYPES } from '@/lib/domain/settings'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { notify } from '@/components/nabdi/notify'
import { OtpField } from '@/components/nabdi/otp-field'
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
import { FileUpload } from '@/components/nabdi/file-upload'
import { useIsDesktop } from '@/hooks/use-media-query'
import { dayMonth } from '@/components/portal/finance/top/format'

const FIELD_OF = {
  ibanInvalid: 'iban', notSaudi: 'iban', sameAccount: 'iban',
  holderRequired: 'holder', nameRequired: 'holder', tooLong: 'holder',
  letterRequired: 'letter', letterType: 'letter', letterTooBig: 'letter',
  otpWrong: 'otp', otpExpired: 'otp', tooManyTries: 'otp', otpNotSent: 'otp', otpLocked: 'otp', tooManyCodes: 'otp',
}

/** Resend countdown in whole seconds (ticks once a second while > 0). */
function useCountdown() {
  const [left, setLeft] = React.useState(0)
  React.useEffect(() => {
    if (left <= 0) return undefined
    const id = setTimeout(() => setLeft((n) => Math.max(0, n - 1)), 1000)
    return () => clearTimeout(id)
  }, [left])
  return [left, setLeft]
}

export function ChangeBankDialog({ open, onOpenChange, data }) {
  const t = useTranslations('settings.dialogs.changeBank')
  const tt = useTranslations('settings.toasts.bank')
  const locale = useLocale()
  const router = useRouter()
  const id = React.useId()
  const { run, pending, errorText } = useModuleAction('settings')
  const holderDefault = pick(data.bank?.holder, locale) ?? ''
  const [iban, setIban] = React.useState('')
  const [holder, setHolder] = React.useState(holderDefault)
  const [letter, setLetter] = React.useState(null)
  const [otp, setOtp] = React.useState('')
  const [errors, setErrors] = React.useState({})
  const [ibanTouched, setIbanTouched] = React.useState(false)
  const [code, setCode] = React.useState({ ownerLast4: data.owner?.last4 ?? null, demoCode: null })
  const [sending, setSending] = React.useState(false)
  const [resendIn, setResendIn] = useCountdown()
  const [last, setLast] = React.useState(false)
  const [triesLeft, setTriesLeft] = React.useState(null)
  const desktop = useIsDesktop()
  const locked = errors.otp === 'otpLocked' || errors.otp === 'tooManyCodes'

  const send = React.useCallback(
    async (step) => {
      setSending(true)
      try {
        const res = await run('bank-change', { step }, { silent: true, refresh: false })
        setCode({ ownerLast4: res.ownerLast4 ?? data.owner?.last4 ?? null, demoCode: res.demoCode ?? null })
        setResendIn(res.otp?.resendIn ?? 60)
        setOtp('')
        setErrors((e) => ({ ...e, otp: null }))
        setTriesLeft(null)
      } catch (e) {
        if (e.code === 'pendingExists' || e.code === 'orgOnly') {
          notify.error(errorText(e.code))
          onOpenChange(false)
          router.refresh()
        } else setErrors((x) => ({ ...x, otp: ['resendTooSoon', 'otpLocked', 'tooManyCodes'].includes(e.code) ? e.code : 'otpNotSent' }))
      } finally {
        setSending(false)
      }
    },
    [run, data.owner?.last4, setResendIn, errorText, onOpenChange, router],
  )

  // Reset + send the code once per opening (state derived during render; the request runs in an effect).
  if (open !== last) {
    setLast(open)
    if (open) {
      setIban('')
      setHolder(holderDefault)
      setLetter(null)
      setOtp('')
      setErrors({})
      setIbanTouched(false)
      setCode({ ownerLast4: data.owner?.last4 ?? null, demoCode: null })
      setTriesLeft(null)
    }
  }
  React.useEffect(() => {
    if (open) send('send-code')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
  }, [open])

  const v = validateIban(iban)
  const ibanError = errors.iban ?? (ibanTouched && iban && !v.ok ? v.error : null)

  // FileUpload checks type / size itself (its own Error state); a valid pick or a removal clears the field error.
  const pickLetter = (f) => {
    setLetter(f)
    setErrors((e) => ({ ...e, letter: null }))
  }

  const submit = async () => {
    const next = {
      iban: !iban ? 'ibanInvalid' : v.ok ? null : v.error,
      holder: holder.trim() ? null : 'holderRequired',
      letter: !letter ? 'letterRequired' : !LETTER_TYPES.includes(letter.type) ? 'letterType' : letter.size > LETTER_MAX_BYTES ? 'letterTooBig' : null,
      otp: /^\d{6}$/.test(otp) ? null : 'otpWrong',
    }
    setIbanTouched(true)
    setErrors(next)
    if (Object.values(next).some(Boolean)) return
    try {
      await run('bank-change', { step: 'submit', iban: normalizeIban(iban), holder: holder.trim(), letter, otp }, { silent: true, refresh: false })
      notify.info(tt('title'), { description: tt('body') })
      onOpenChange(false)
      router.refresh()
    } catch (e) {
      const field = FIELD_OF[e.code]
      if (field) {
        setErrors((x) => ({ ...x, [field]: e.code }))
        if (field === 'otp') {
          // Wrong code: the digits stay (OTP Invalid, Figma 2049:29471); expired / locked clear them.
          if (e.code !== 'otpWrong') setOtp('')
          setTriesLeft(e.code === 'otpWrong' && Number.isFinite(e.data?.triesLeft) ? e.data.triesLeft : null)
        }
      } else {
        notify.error(errorText(e.code))
        if (e.code === 'pendingExists' || e.code === 'orgOnly') {
          onOpenChange(false)
          router.refresh()
        }
      }
    }
  }

  const err = (key) => errors[key] && <FieldError>{errorText(errors[key])}</FieldError>

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent className="md:max-w-[min(536px,calc(100%-2rem))]" closeLabel={t('close')}>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('current', { bank: pick(data.bank?.name, locale), last4: data.bank?.last4 })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <form
            id={`${id}-form`}
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <Field data-tour="bank-iban" data-invalid={ibanError ? true : undefined}>
              <FieldLabel htmlFor={`${id}-iban`}>{t('iban')}</FieldLabel>
              <Input
                id={`${id}-iban`}
                dir="ltr"
                value={iban}
                placeholder={t('ibanPlaceholder')}
                autoComplete="off"
                spellCheck={false}
                maxLength={34}
                aria-invalid={ibanError ? true : undefined}
                aria-describedby={`${id}-iban-d`}
                className="text-start"
                onChange={(e) => {
                  setIban(e.target.value.toUpperCase())
                  setErrors((x) => ({ ...x, iban: null }))
                }}
                onBlur={() => {
                  setIbanTouched(true)
                  if (v.ok) setIban(formatIban(iban))
                }}
              />
              {ibanError ? (
                <FieldError id={`${id}-iban-d`}>{errorText(ibanError)}</FieldError>
              ) : (
                v.ok && <FieldDescription id={`${id}-iban-d`}>{t('bankDetected', { bank: pick(v.bank, locale) })}</FieldDescription>
              )}
            </Field>

            <Field data-tour="bank-holder" data-invalid={errors.holder ? true : undefined}>
              <FieldLabel htmlFor={`${id}-holder`}>{t('holder')}</FieldLabel>
              <Input
                id={`${id}-holder`}
                value={holder}
                maxLength={200}
                aria-invalid={errors.holder ? true : undefined}
                onChange={(e) => {
                  setHolder(e.target.value)
                  setErrors((x) => ({ ...x, holder: null }))
                }}
              />
              {errors.holder ? err('holder') : <FieldDescription>{t('holderHint')}</FieldDescription>}
            </Field>

            <Field data-tour="bank-letter" data-invalid={errors.letter ? true : undefined}>
              <FieldLabel id={`${id}-letter-l`}>{t('letter')}</FieldLabel>
              <FileUpload
                variant="dropzone"
                size={desktop ? 'md' : 'xl'}
                types={LETTER_TYPES}
                maxBytes={LETTER_MAX_BYTES}
                removeLabel={t('letterRemove')}
                value={letter}
                onChange={pickLetter}
                onReject={() => setErrors((e) => ({ ...e, letter: null }))}
                error={!letter && errors.letter ? errorText(errors.letter) : null}
                invalid={Boolean(errors.letter)}
                disabled={pending}
                aria-describedby={`${id}-letter-l`}
              />
              {letter && errors.letter && err('letter')}
            </Field>

            <Field data-tour="bank-otp" data-invalid={errors.otp ? true : undefined}>
              <FieldLabel id={`${id}-otp-l`}>{t('otp')}</FieldLabel>
              <OtpField
                value={otp}
                onChange={(x) => {
                  setOtp(x)
                  setErrors((e) => ({ ...e, otp: null }))
                }}
                invalid={Boolean(errors.otp) && !locked}
                disabled={sending || locked}
                aria-labelledby={`${id}-otp-l`}
              />
              {code.ownerLast4 && <FieldDescription>{t('otpHint', { last4: code.ownerLast4 })}</FieldDescription>}
              {errors.otp && (
                <FieldError>
                  {errors.otp === 'otpWrong' && triesLeft != null ? t('otpWrongTries', { left: triesLeft }) : errorText(errors.otp)}
                </FieldError>
              )}
              {code.demoCode && (
                <FieldDescription>{t.rich('demoCode', { code: code.demoCode, c: (x) => <bdi dir="ltr" className="tabular-nums">{x}</bdi> })}</FieldDescription>
              )}
              {/* Wrong code: the countdown line hides (Figma 2049:29471); locked: no resend (2049:29548). */}
              {!locked && !(errors.otp === 'otpWrong' && resendIn > 0) && (
                <div className="flex flex-wrap items-center gap-2">
                  {resendIn > 0 ? (
                    <span className="type-caption text-muted-foreground" aria-live="polite">
                      {t('resendIn', { seconds: resendIn })}
                    </span>
                  ) : (
                    <Button type="button" variant="outline" size="sm" onClick={() => send('resend')} loading={sending} disabled={sending || pending}>
                      {t('resend')}
                    </Button>
                  )}
                </div>
              )}
            </Field>

            <Alert variant="warning">
              <AlertDescription>{t('warning', { payday: dayMonth(data.currentPayday, locale) })}</AlertDescription>
            </Alert>
          </form>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="bank-submit" type="submit" form={`${id}-form`} loading={pending && !sending} disabled={pending || locked || otp.length < 6}>
            {t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
