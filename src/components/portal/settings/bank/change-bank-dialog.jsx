'use client'

// Dialog · Change bank «غيّر حساب التسويات» (AR 2029:8317 / EN 2031:28500; WAVE6_MAP §7.2, D12–D14, Q29–Q32).
// Opening sends the code to the owner (settings/bank-change step send-code); resend after 60 s. Fields: new IBAN (LTR,
// live bank name once it validates: SA + 22 digits + mod-97), holder (prefilled, must match the CR), bank letter
// (FilePickButton, PDF / JPG / PNG ≤ 5 MB, metadata only), 6-digit code (OtpField). Warning: the current week's payday
// stays on the current account. «أرسل للتحقق» → pending Nabdi check, toast bank (info).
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
import { FilePickButton } from '@/components/portal/file-pick-button'
import { dayMonth } from '@/components/portal/finance/top/format'

const FIELD_OF = {
  ibanInvalid: 'iban', notSaudi: 'iban', sameAccount: 'iban',
  holderRequired: 'holder', nameRequired: 'holder', tooLong: 'holder',
  letterRequired: 'letter', letterType: 'letter', letterTooBig: 'letter',
  otpWrong: 'otp', otpExpired: 'otp', tooManyTries: 'otp', otpNotSent: 'otp',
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

  const send = React.useCallback(
    async (step) => {
      setSending(true)
      try {
        const res = await run('bank-change', { step }, { silent: true, refresh: false })
        setCode({ ownerLast4: res.ownerLast4 ?? data.owner?.last4 ?? null, demoCode: res.demoCode ?? null })
        setResendIn(res.otp?.resendIn ?? 60)
        setOtp('')
        setErrors((e) => ({ ...e, otp: null }))
      } catch (e) {
        if (e.code === 'pendingExists' || e.code === 'orgOnly') {
          notify.error(errorText(e.code))
          onOpenChange(false)
          router.refresh()
        } else setErrors((x) => ({ ...x, otp: e.code === 'resendTooSoon' ? 'resendTooSoon' : 'otpNotSent' }))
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
    }
  }
  React.useEffect(() => {
    if (open) send('send-code')
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opening
  }, [open])

  const v = validateIban(iban)
  const ibanError = errors.iban ?? (ibanTouched && iban && !v.ok ? v.error : null)

  const pickLetter = (f) => {
    setLetter(f)
    setErrors((e) => ({ ...e, letter: f && !LETTER_TYPES.includes(f.type) ? 'letterType' : f && f.size > LETTER_MAX_BYTES ? 'letterTooBig' : null }))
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
        if (field === 'otp') setOtp('')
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
            <Field data-invalid={ibanError ? true : undefined}>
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

            <Field data-invalid={errors.holder ? true : undefined}>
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

            <Field data-invalid={errors.letter ? true : undefined}>
              <FieldLabel>{t('letter')}</FieldLabel>
              <FilePickButton
                label={t('letterUpload')}
                removeLabel={t('letterRemove')}
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                value={letter}
                onChange={pickLetter}
                invalid={Boolean(errors.letter)}
                disabled={pending}
              />
              {errors.letter ? err('letter') : !letter && <FieldDescription>{t('letterHint')}</FieldDescription>}
            </Field>

            <Field data-invalid={errors.otp ? true : undefined}>
              <FieldLabel id={`${id}-otp-l`}>{t('otp')}</FieldLabel>
              <OtpField
                value={otp}
                onChange={(x) => {
                  setOtp(x)
                  setErrors((e) => ({ ...e, otp: null }))
                }}
                invalid={Boolean(errors.otp)}
                disabled={sending}
                aria-labelledby={`${id}-otp-l`}
              />
              {errors.otp ? err('otp') : code.ownerLast4 && <FieldDescription>{t('otpHint', { last4: code.ownerLast4 })}</FieldDescription>}
              {code.demoCode && (
                <FieldDescription>{t.rich('demoCode', { code: code.demoCode, c: (x) => <bdi dir="ltr" className="tabular-nums">{x}</bdi> })}</FieldDescription>
              )}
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
          <Button type="submit" form={`${id}-form`} loading={pending && !sending} disabled={pending}>
            {t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
