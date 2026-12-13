'use client'

// Payment-code QR card (composition C6; Case › Pay at clinic AR 37:20988 / EN 41:23057, 768 37:21398 / 41:23697).
// Card p-7 centred: title «رمز الدفع» + countdown chip at the end («ينتهي بعد 9:42», amber; red under 1 min);
// sub Body sm muted; QR tile 232 rounded-xl border bg-card p-4 (modules in currentColor = text-foreground token,
// no raw hex); amount (H2, formatMoney); «رقم الدفع» Caption muted + code Label (LTR); waiting pill bg-muted
// rounded-full + Spinner + Caption muted; methods Caption muted (text only, no logos); actions Outline sm
// «رمز جديد» (`refresh-2`) · «اطبع الرمز» (`printer`), Arabic order right → left.
// Expired (10-min validity over): QR faded with «انتهى الرمز», chip destructive, no waiting pill,
// «رمز جديد» becomes the Default (primary) button.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { QRCodeSVG } from 'qrcode.react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import { formatMoney } from '@/lib/money'
import { CountdownChip } from './countdown-chip'

const T = {
  title: { ar: 'رمز الدفع', en: 'Payment code' },
  sub: {
    ar: 'خلّ المريض يمسح الرمز بكاميرا جواله، ويدفع من صفحة نبضي الآمنة.',
    en: "Have the patient scan it with their phone camera and pay on Nabdi's secure page.",
  },
  // Inferred (expired state not opened in Figma).
  subExpired: {
    ar: 'انتهى وقت الرمز. اطلع رمز جديد عشان يكمّل المريض الدفع.',
    en: 'This code has expired. Make a new code so the patient can finish paying.',
  },
  expiredChip: { ar: 'انتهى الرمز', en: 'Code expired' },
  paymentNo: { ar: 'رقم الدفع', en: 'Payment no.' },
  waiting: { ar: 'ننتظر المريض يدفع... الصفحة تتحدّث لحالها', en: 'Waiting for the patient to pay... this page updates itself' },
  methods: { ar: 'مدى · بطاقات ائتمانية · Apple Pay · تمارا', en: 'mada · credit cards · Apple Pay · Tamara' },
  newCode: { ar: 'رمز جديد', en: 'New code' },
  print: { ar: 'اطبع الرمز', en: 'Print code' },
  qr: { ar: (c) => `رمز QR للدفع ${c}`, en: (c) => `Payment QR code ${c}` },
}

/**
 * code ('NB-P-5531'), url (QR payload), amount (halalas), expiresAt + now (ms | ISO), expired (force the state),
 * onNewCode(), onPrint(), onExpire(). methods (node; default as drawn).
 */
export function PaymentCodeCard({ code, url, amount, expiresAt, now, expired: forced, onNewCode, onPrint, onExpire, methods, className }) {
  const locale = useLocale()
  const [timedOut, setTimedOut] = React.useState(false)
  const expired = forced ?? timedOut
  const handleExpire = React.useCallback(() => {
    setTimedOut(true)
    onExpire?.()
  }, [onExpire])

  const newCode = (
    <Button key="new" variant={expired ? 'default' : 'outline'} size="sm" onClick={onNewCode}>
      <Icon name="refresh-2" />
      {T.newCode[locale]}
    </Button>
  )
  const print = (
    <Button key="print" variant="outline" size="sm" onClick={onPrint} disabled={expired}>
      <Icon name="printer" />
      {T.print[locale]}
    </Button>
  )
  // Arabic: primary rightmost (first); English: primary last.
  const actions = locale === 'ar' ? [newCode, print] : [print, newCode]

  return (
    <Card data-slot="payment-code-card" data-expired={expired || undefined} className={cn('h-full gap-5 md:p-7', className)}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="type-h4 text-foreground">{T.title[locale]}</h3>
        {expired ? (
          <span className="inline-flex h-7 items-center gap-1 rounded-full bg-destructive-soft px-2.5 type-label-xs text-destructive-soft-foreground">
            <Icon name="timer-1" size={14} />
            {T.expiredChip[locale]}
          </span>
        ) : (
          <CountdownChip deadline={expiresAt} now={now} variant="expires" urgentBelowSec={60} onExpire={handleExpire} />
        )}
      </div>

      <div className="flex flex-col items-center gap-4 text-center">
        <p className="type-body-sm text-muted-foreground">{expired ? T.subExpired[locale] : T.sub[locale]}</p>

        <div className="relative rounded-xl border border-border bg-card p-4 text-foreground">
          <QRCodeSVG
            value={url ?? code}
            size={200}
            level="M"
            bgColor="transparent"
            fgColor="currentColor"
            role="img"
            aria-label={T.qr[locale](code)}
            className={cn('block size-[200px] transition-opacity', expired && 'opacity-10')}
          />
          {expired && (
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="rounded-full bg-card px-3 py-1 type-label-sm text-destructive shadow-xs">{T.expiredChip[locale]}</span>
            </span>
          )}
        </div>

        <div className="type-h2 tabular-nums text-foreground">
          <bdi>{formatMoney(amount, locale)}</bdi>
        </div>
        <div className="flex items-baseline gap-2">
          <span className="type-caption text-muted-foreground">{T.paymentNo[locale]}</span>
          <bdi dir="ltr" className="type-label text-foreground">
            {code}
          </bdi>
        </div>

        {!expired && (
          <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-2 type-caption text-muted-foreground" aria-live="polite">
            <Spinner size="sm" decorative />
            {T.waiting[locale]}
          </div>
        )}
        <p className="type-caption text-muted-foreground">{methods ?? T.methods[locale]}</p>

        <div className="flex flex-wrap items-center justify-center gap-2">{actions}</div>
      </div>
    </Card>
  )
}
