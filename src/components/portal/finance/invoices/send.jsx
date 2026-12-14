'use client'

// Send the invoice to the patient (map §2.2 / §7.3, D19; shared v15.4 rule: never app-only).
//   useInvoiceChannelRows(patient, sentChannels) → rows for the shared SendToPatient card (Invoice detail) and the
//     dialog: SMS · WhatsApp · Nabdi app · Email · Printed from the patient's profile; a channel without a contact is
//     disabled with its reason («ما عندنا بريده»); a channel already used for this invoice starts UNCHECKED and reads
//     «انرسلت 3 رجب · 4:12 م» (lead rule fixing the card / dialog conflict); the others with a contact start checked,
//     except Printed. If that leaves the app alone, the other profile channels start checked too (never app-only).
//   useSendInvoice() → send(invoice, keys): POST finance/send-invoice → toast «انرسلت الفاتورة» + the channels used;
//     Printed opens the A4 print view in a new tab.
//   SendInvoiceDialog (AR 2010:4944 / EN 2011:17627): 512 wide; group label + Choice Rows; privacy Alert; Outline Cancel
//     + Default Send (footer order from the DS dialog: AR primary rightmost, EN primary last).
// Contacts are never shown (channel availability only).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldLegend, FieldSet } from '@/components/ui/field'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
import { CHANNEL_ORDER, ltr, openPrint, sexOf, useFinanceFormat } from './format'

const PROFILE = ['sms', 'whatsapp', 'app', 'email']

/** sentChannels: { sms: at, … } (invoiceDetail) — or derive it from sends[] with sentFrom(). */
export function sentFrom(sends = []) {
  const out = {}
  for (const s of sends) for (const c of s.channels ?? []) out[c] = s.at
  return out
}

export function useInvoiceChannelRows(patient, sentChannels = {}) {
  const t = useTranslations('finance.channelRows')
  const f = useFinanceFormat()
  const sex = sexOf(patient)
  return CHANNEL_ORDER.map((key) => {
    const available = key === 'print' || Boolean(patient?.channels?.[key])
    const sentAt = sentChannels[key]
    if (!available) return { key, disabledReason: t(`none.${key}`, { sex }) }
    return {
      key,
      detail: sentAt && key !== 'print' ? t('sent', { date: f.day(sentAt), time: f.time(sentAt) }) : t(key, { sex }),
      checked: !sentAt && key !== 'print',
    }
  })
}

/**
 * Default selection of the rows above. When that would leave the app alone (never app-only), the other profile
 * channels are checked too, even if already used (re-sending is allowed).
 */
export function defaultKeys(rows) {
  const keys = rows.filter((r) => r.checked && !r.disabledReason).map((r) => r.key)
  if (!keys.length || keys.every((k) => k === 'app')) {
    const more = rows.filter((r) => !r.disabledReason && ['sms', 'whatsapp', 'email'].includes(r.key)).map((r) => r.key)
    if (more.length) return [...more, ...keys]
  }
  return keys
}
/** Never app-only (D19): the app alone is refused, also client-side. */
export const appOnly = (keys) => keys.length > 0 && keys.every((k) => k === 'app')

export function useSendInvoice() {
  const tt = useTranslations('finance.toasts.sent')
  const f = useFinanceFormat()
  const { run, pending } = useModuleAction('finance')
  const send = React.useCallback(
    async (invoice, keys) => {
      const res = await run('send-invoice', { id: invoice.id, channels: keys }, { success: (r) => [tt('title'), f.channels(r.sent.channels)] })
      if (res && keys.includes('print')) openPrint(f.locale, invoice.id)
      return res
    },
    [run, tt, f],
  )
  return { send, pending }
}

/** invoice: { id, patient { name, sex, channels }, sentChannels? | sends? } */
export function SendInvoiceDialog({ invoice, open, onOpenChange, onDone }) {
  const t = useTranslations('finance.dialogs.sendInvoice')
  const te = useTranslations('finance.errors')
  const f = useFinanceFormat()
  const sent = invoice?.sentChannels ?? sentFrom(invoice?.sends)
  const rows = useInvoiceChannelRows(invoice?.patient, sent)
  const { send, pending } = useSendInvoice()
  const [keys, setKeys] = React.useState([])
  const [last, setLast] = React.useState(null)
  const k = open ? invoice?.id : null
  if (k !== last) {
    setLast(k)
    if (k) setKeys(defaultKeys(rows))
  }
  if (!invoice) return null
  const onlyApp = appOnly(keys)

  const submit = async () => {
    const res = await send(invoice, keys)
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {ltr(invoice.id)} · {f.name(invoice.patient?.name)}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <FieldSet className="gap-0">
            <FieldLegend variant="label" className="mb-2">
              {t('group')}
            </FieldLegend>
            {rows.map((r) => (
              <ChoiceRow
                key={r.key}
                label={f.channels([r.key])}
                description={r.disabledReason ?? r.detail}
                disabled={Boolean(r.disabledReason)}
                checked={!r.disabledReason && keys.includes(r.key)}
                onCheckedChange={(on) => setKeys((cur) => (on === true ? [...cur.filter((x) => x !== r.key), r.key] : cur.filter((x) => x !== r.key)))}
                className="min-h-11"
              />
            ))}
          </FieldSet>
          {onlyApp && (
            <span role="alert" className="type-caption text-destructive">
              {te('appOnly')}
            </span>
          )}
          <Alert>
            <AlertTitle>{t('privacy')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button onClick={submit} disabled={pending || !keys.length || onlyApp} loading={pending}>
            {t('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
