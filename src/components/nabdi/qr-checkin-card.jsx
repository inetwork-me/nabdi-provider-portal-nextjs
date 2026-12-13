'use client'

import { useLocale } from 'next-intl'
import { QRCodeSVG } from 'qrcode.react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { notify } from '@/components/nabdi/notify'

const T = {
  ar: {
    title: 'سجّل حضورك من الاستقبال',
    description: 'اعرض الرمز على جهاز الاستقبال أو للموظف.',
    codeLabel: 'رقم الحجز',
    send: 'أرسله لي عبر',
    channels: { sms: 'رسالة', whatsapp: 'واتساب', email: 'إيميل' },
    copy: 'انسخ رقم الحجز',
    copied: 'نسخنا رقم الحجز',
    qr: (c) => `رمز QR لرقم الحجز ${c}`,
  },
  en: {
    title: 'Check in at reception',
    description: 'Show this code at the kiosk or the reception desk.',
    codeLabel: 'Booking code',
    send: 'Send it to me by',
    channels: { sms: 'SMS', whatsapp: 'WhatsApp', email: 'Email' },
    copy: 'Copy booking code',
    copied: 'Booking code copied',
    qr: (c) => `QR code for booking ${c}`,
  },
}

const CHANNELS = [
  { key: 'sms', icon: 'message-text' },
  { key: 'whatsapp', icon: 'whatsapp' },
  { key: 'email', icon: 'sms' },
]

/**
 * QR Check-in Card (Figma 40:863 · LTR 40:566 / RTL 40:613, 358 wide).
 * Title (Title, centred) · description (Body sm muted) · QR 180 in a card frame with a hairline border
 * (modules = currentColor = foreground token, so no raw colour) · booking code (Caption muted label + Heading 3, always LTR)
 * · summary chip (muted, calendar-tick) · Separator · "Send it to me by" (Label sm, start) · 3 equal Outline sm buttons
 * SMS (message-text) · WhatsApp (whatsapp) · Email (sms), in reading order — never app-only.
 * copyable: adds an Icon Button (copy) next to the code — the W4 brief asks for it, Figma does not draw it (default off).
 * Props: code ("NB-48213"), value (QR payload, default = code), summary (string), onSend(channel), title, description.
 */
export function QrCheckinCard({ code, value, summary, onSend, copyable = false, title, description, className, ...props }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(code)
      notify.success(t.copied)
    } catch {
      /* clipboard blocked: nothing to do, the code is visible */
    }
  }
  return (
    <div
      data-slot="qr-checkin-card"
      className={cn('flex w-full max-w-[358px] flex-col items-center gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm', className)}
      {...props}
    >
      <h3 className="w-full text-center type-title text-foreground">{title ?? t.title}</h3>
      <p className="w-full text-center type-body-sm text-muted-foreground">{description ?? t.description}</p>
      <div className="flex size-[180px] items-center justify-center rounded-lg border border-border bg-card p-3 text-foreground">
        <QRCodeSVG value={value ?? code} size={154} level="M" bgColor="transparent" fgColor="currentColor" role="img" aria-label={t.qr(code)} />
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <span className="type-caption text-muted-foreground">{t.codeLabel}</span>
        <span className="flex items-center gap-1">
          <span dir="ltr" className="type-h3 tabular-nums text-foreground select-all">
            {code}
          </span>
          {copyable && (
            <SimpleTooltip label={t.copy}>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={t.copy} onClick={copy}>
                <Icon name="copy" />
              </Button>
            </SimpleTooltip>
          )}
        </span>
      </div>
      {summary && (
        <div className="flex items-center gap-1.5 rounded-md bg-muted px-3 py-2 type-body-sm text-foreground">
          <Icon name="calendar-tick" size={16} />
          <span>{summary}</span>
        </div>
      )}
      <Separator />
      <span className="w-full type-label-sm text-foreground">{t.send}</span>
      <div className="flex w-full gap-2">
        {CHANNELS.map((c) => (
          <Button key={c.key} type="button" variant="outline" size="sm" className="flex-1" onClick={() => onSend?.(c.key)}>
            <Icon name={c.icon} />
            {t.channels[c.key]}
          </Button>
        ))}
      </div>
    </div>
  )
}
