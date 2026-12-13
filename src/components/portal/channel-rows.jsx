'use client'

// Supply Send-to channel rows (local pattern; Invoices Send sheet 119:2940, Providers Invite sheet).
// Never app-only: WhatsApp · SMS · Email · Printed copy. Each row = bordered box (rounded-lg p-3, checked →
// border-primary) with the channel name (Label sm) + detail (Caption muted; phone / email kept LTR) and a DS
// Checkbox at the logical end. The whole row is the label, so the 44 px target is the row.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'

export const CHANNELS = [
  { key: 'whatsapp', label: { ar: 'واتساب', en: 'WhatsApp' } },
  { key: 'sms', label: { ar: 'رسالة SMS', en: 'SMS' } },
  { key: 'email', label: { ar: 'الإيميل', en: 'Email' } },
  {
    key: 'print',
    label: { ar: 'نسخة مطبوعة', en: 'Printed copy' },
    detail: { ar: 'تنطبع على ورق A4 مع رمز QR من طابعة الفرع', en: 'Printed on A4 with a QR code at the branch printer' },
  },
]

/**
 * value: { whatsapp: true, email: true }. onChange(next). details: { whatsapp: '+966 5• ••• 4321' } (always masked: the provider never sees a patient's contact)
 * (shown LTR). disabled: { email: «ما عندنا بريده» } → that row stays visible, disabled, with its reason (never hidden).
 * (shown LTR). legend: question above the rows (e.g. «وين ترسلها؟»). channels: override/limit the list.
 */
export function ChannelRows({ value = {}, onChange, details = {}, disabled = {}, legend, channels = CHANNELS, className }) {
  const locale = useLocale()
  const id = React.useId()
  return (
    <fieldset data-slot="channel-rows" className={cn('flex flex-col gap-3', className)}>
      {legend && <legend className="mb-3 type-label-sm text-foreground">{legend}</legend>}
      {channels.map((c) => {
        const reason = disabled[c.key]
        const off = reason != null
        const checked = !off && !!value[c.key]
        const detail = details[c.key] ?? c.detail?.[locale]
        const isContact = !!details[c.key]
        const cid = `${id}-${c.key}`
        return (
          <label
            key={c.key}
            htmlFor={cid}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-lg border bg-card p-3 transition-colors',
              off ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:bg-accent/40',
              checked ? 'border-primary' : 'border-border',
            )}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="type-label-sm text-foreground">{c.label[locale]}</span>
              {off && <span className="type-caption text-muted-foreground">{reason}</span>}
              {!off && detail && (
                <span className="truncate type-caption text-muted-foreground">
                  {isContact ? <bdi dir="ltr">{detail}</bdi> : detail}
                </span>
              )}
            </span>
            <Checkbox id={cid} checked={checked} disabled={off} onCheckedChange={(v) => onChange?.({ ...value, [c.key]: v === true })} />
          </label>
        )
      })}
    </fieldset>
  )
}
