'use client'

// Send-to-patient block (composition C7; Booking detail 27:9003 / EN 35:19692, Invoice detail C 2008:3537 /
// EN 2011:13956, Visit detail B 2027:2910). Never app-only: SMS · WhatsApp · Email · Printed + Nabdi app, built from
// the patient profile. A channel without a contact is DISABLED with its reason («ما عندنا بريده»), never hidden.
// Contacts are never shown raw: pass the masked text (see maskPhone) or a description («على جواله المسجّل»).
// Card p-6: title (Title) + sub (Caption muted), then DS Checkbox rows (gap 16): checkbox at the start, label Body +
// detail Caption muted under it. Printed is a row (`print` in channels) or a button (printAs="button", Booking detail).
// Actions: layout "split" = primary + Outline «اطبعها» side by side, equal width (Booking); "end" = one Default sm
// button at the end of the row (Invoice / Visit). Arabic: primary rightmost; English: primary last.
// Sending is mocked by the page: onSend(selectedKeys) → log + notify.success.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'

export const SEND_CHANNELS = {
  sms: { ar: 'رسالة نصية', en: 'SMS' },
  whatsapp: { ar: 'واتساب', en: 'WhatsApp' },
  email: { ar: 'البريد', en: 'Email' },
  app: { ar: 'تطبيق نبضي', en: 'Nabdi app' },
  print: { ar: 'مطبوعة', en: 'Printed' },
}

const T = {
  title: { ar: 'أرسل للمريض', en: 'Send to patient' },
  send: { ar: 'أرسل', en: 'Send' },
  print: { ar: 'اطبعها', en: 'Print' },
}

/** "+966501234821" → "+966 5• ••• 4821" (always LTR; keeps the first mobile digit and the last 4). */
export function maskPhone(phone) {
  const d = String(phone ?? '').replace(/\D/g, '')
  if (d.length < 8) return ''
  const local = d.startsWith('966') ? d.slice(3) : d.replace(/^0/, '')
  return `+966 ${local[0]}• ••• ${local.slice(-4)}`
}

/**
 * channels: [{ key: 'sms'|'whatsapp'|'email'|'app'|'print', label?, detail? (masked contact / description),
 *   disabledReason? (shown instead of detail; the row is disabled), checked? (default selection) }].
 * title, description, sendLabel, sendIcon ('send-2'), layout: 'split' | 'end' | 'start' (Visit detail draws it at the start), printAs: 'row' | 'button',
 * onSend(keys[]), onPrint(). value/onChange for a controlled selection.
 * sendDisabledReason: the role may not send (server refuses) → Send stays visible but disabled with this tooltip.
 * hideActions: no button row (Case «وين نرسل الخطة؟» 37:18044: the page's «أرسل الخطة للمريض» sends).
 */
export function SendToPatient({
  title,
  description,
  channels = [],
  sendLabel,
  sendIcon = 'send-2',
  layout = 'end',
  printAs = 'row',
  printLabel,
  onSend,
  onPrint,
  value,
  onChange,
  hideActions = false,
  sendDisabledReason,
  className,
}) {
  const locale = useLocale()
  const id = React.useId()
  const [inner, setInner] = React.useState(() => channels.filter((c) => c.checked && !c.disabledReason).map((c) => c.key))
  const selected = value ?? inner
  const toggle = (key, on) => {
    const next = on ? [...selected.filter((k) => k !== key), key] : selected.filter((k) => k !== key)
    if (value === undefined) setInner(next)
    onChange?.(next)
  }
  const rows = channels.filter((c) => !(printAs === 'button' && c.key === 'print'))

  const sendText = sendLabel ?? T.send[locale]
  const sendBtn = (
    <Button
      key="send"
      size={layout === 'split' ? 'default' : 'sm'}
      disabled={!selected.length || !!sendDisabledReason}
      onClick={() => onSend?.(selected)}
      tabIndex={sendDisabledReason ? -1 : undefined}
      aria-hidden={sendDisabledReason ? 'true' : undefined}
      className={cn(layout === 'split' && 'flex-1', sendDisabledReason && 'pointer-events-none w-full')}
    >
      <Icon name={sendIcon} />
      {sendText}
    </Button>
  )
  const send = sendDisabledReason ? (
    <SimpleTooltip key="send" label={sendDisabledReason}>
      <span
        tabIndex={0}
        role="button"
        aria-disabled="true"
        aria-label={`${sendText}. ${sendDisabledReason}`}
        data-disabled-reason={sendDisabledReason}
        className={cn('inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring', layout === 'split' && 'flex-1')}
      >
        {sendBtn}
      </span>
    </SimpleTooltip>
  ) : (
    sendBtn
  )
  const print =
    printAs === 'button' ? (
      <Button key="print" variant="outline" onClick={onPrint} className="flex-1">
        <Icon name="printer" />
        {printLabel ?? T.print[locale]}
      </Button>
    ) : null
  const actions = (locale === 'ar' ? [send, print] : [print, send]).filter(Boolean)

  return (
    <Card data-slot="send-to-patient" className={cn('h-full gap-4 md:p-6', className)}>
      <div className="flex flex-col gap-1">
        <h3 className="type-title text-foreground">{title ?? T.title[locale]}</h3>
        {description && <p className="type-body-sm text-muted-foreground">{description}</p>}
      </div>

      {/* A 85:25274: description + channel details Body sm, rows 8 apart (v1.1). */}
      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">{title ?? T.title[locale]}</legend>
        {rows.map((c) => {
          const cid = `${id}-${c.key}`
          const disabled = !!c.disabledReason
          const detail = disabled ? c.disabledReason : c.detail
          const isContact = typeof detail === 'string' && /[•\d]{3}/.test(detail) && !disabled
          return (
            <label
              key={c.key}
              htmlFor={cid}
              className={cn('flex min-h-11 items-start gap-3', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}
            >
              <Checkbox
                id={cid}
                className="mt-1"
                disabled={disabled}
                checked={!disabled && selected.includes(c.key)}
                onCheckedChange={(v) => toggle(c.key, v === true)}
                aria-describedby={detail ? `${cid}-d` : undefined}
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className={cn('type-label-sm', disabled ? 'text-muted-foreground' : 'text-foreground')}>
                  {c.label ?? SEND_CHANNELS[c.key]?.[locale]}
                </span>
                {detail && (
                  <span id={`${cid}-d`} className={cn('type-body-sm', disabled ? 'text-muted-foreground/70' : 'text-muted-foreground')}>
                    {isContact ? <bdi dir="ltr">{detail}</bdi> : detail}
                  </span>
                )}
              </span>
            </label>
          )
        })}
      </fieldset>

      {!hideActions && (
        <div className={cn('mt-auto flex items-center gap-3', layout === 'split' ? 'w-full' : layout === 'start' ? 'justify-start' : 'justify-end')}>{actions}</div>
      )}
    </Card>
  )
}
