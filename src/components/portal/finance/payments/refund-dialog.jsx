'use client'

// Dialog · Refund «استرداد» (AR 2010:4519 / EN 2011:17451; map §7.4, D4). Opened from the Invoice detail page top
// (secondary «استرداد», ⋯ below 1024) and the Invoices row menu. 536 wide (Figma), p-24.
//   On open: POST finance/refund { invoiceId, check: true } → refundable rest, gross, commission, fee rate, gateway.
//   «وش تسترد؟» RadioGroup: «جزء من المبلغ» (default, as drawn) / «المبلغ كامل» (locks the amount to the rest).
//   Amount (Currency Input, helper «لين 2,590.00») + Reason (Select; options = builder copy, map §12.3); «سبب ثاني»
//   asks for a note. Money rows: «يرجع للمريض» · «ترجع لك عمولة نبضي» · «ينقص من صافيك» (primary) computed with the
//   read from the server's refund plan preview (refund-math.js). Info Alert per gateway (Tamara / card · mada · Apple Pay / cash).
//   v1.3 (2010:4519 / EN 2011:17451): «وين يرجع المبلغ؟» Radio Cards between Reason and the money rows: «محفظة نبضي»
//   (first: right in AR, left in EN) + «تمارا» or «البطاقة (مدى)» per the payment method (default = the original method,
//   as drawn) + the channels hint; sent as `destination` ('wallet' | 'original'). No field for a cash refund.
//   «أكّد الاسترداد» → POST finance/refund → toast «انرسل الاسترداد»; the page refreshes (credit note, status).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { REFUND_REASONS } from '@/lib/domain/finance'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { RadioCard } from '@/components/nabdi/radio-card'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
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
import { ltr, sexOf, useFinanceFormat } from '@/components/portal/finance/invoices/format'
import { parseAmount, refundEffect } from './refund-math'

/** Loads the refund check of an invoice while `open`. → { data, error } */
export function useRefundCheck(invoiceId, open) {
  const { check, errorText } = useModuleAction('finance')
  const [state, setState] = React.useState({ key: null, data: null, error: null })
  React.useEffect(() => {
    if (!open || !invoiceId) return
    let alive = true
    check('refund', { invoiceId, check: true })
      .then((data) => alive && setState({ key: invoiceId, data, error: null }))
      .catch((e) => alive && setState({ key: invoiceId, data: null, error: errorText(e.code) }))
    return () => {
      alive = false
    }
  }, [open, invoiceId, check, errorText])
  return state.key === invoiceId ? state : { data: null, error: null }
}

function MoneyRow({ label, value, strong }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="type-body-sm text-muted-foreground">{label}</span>
      <span className={strong ? 'type-label text-primary tabular-nums' : 'type-label-sm text-foreground tabular-nums'}>
        <bdi>{value}</bdi>
      </span>
    </div>
  )
}

/** invoice: { id, patient { name, sex }, totalHalalas } */
export function RefundDialog({ invoice, open, onOpenChange, onDone }) {
  const t = useTranslations('finance.dialogs.refund')
  const tr = useTranslations('finance.refunds')
  const te = useTranslations('finance.errors')
  const tt = useTranslations('finance.toasts.refunded')
  const tf = useTranslations('finance')
  const f = useFinanceFormat()
  const id = React.useId()
  const { run, pending } = useModuleAction('finance')
  const { data, error } = useRefundCheck(invoice?.id, open)
  const [kind, setKind] = React.useState('partial')
  const [text, setText] = React.useState('')
  const [reason, setReason] = React.useState('')
  const [note, setNote] = React.useState('')
  const [err, setErr] = React.useState(null)
  const [destination, setDestination] = React.useState('original')

  const [last, setLast] = React.useState(null)
  const k = open ? invoice?.id : null
  if (k !== last) {
    setLast(k)
    if (k) {
      setKind('partial')
      setText('')
      setReason('')
      setNote('')
      setErr(null)
      setDestination('original')
    }
  }
  if (!invoice) return null

  const rest = data?.refundable ?? 0
  const amount = kind === 'full' ? rest : parseAmount(text)
  const valid = Number.isInteger(amount) && amount > 0 && amount <= rest
  const effect = data && valid ? refundEffect(data, amount) : null
  const money = (h) => (h == null ? '—' : f.money(h))
  const sex = sexOf(invoice.patient)
  const etaKey = data?.etaKey ?? 'card'
  // v1.1 §6a.4: the «رسوم الدفع … ما ترجع» sentence only when a fee is actually kept (fee + its VAT > 0).
  const kept = refundEffect(data, valid ? amount : rest)
  const feeKept = (kept?.feeKept ?? 0) + (kept?.feeVatKept ?? 0)
  const canChoose = etaKey !== 'cash'
  const toWallet = canChoose && destination === 'wallet'
  const feeNote =
    etaKey === 'cash'
      ? t('feeNote.cash')
      : [
          toWallet ? t('feeNote.wallet') : t(`feeNote.${etaKey === 'tamara' ? 'tamara' : 'card'}`, { dest: tr('dest', { method: data?.method ?? 'card', sex }) }),
          feeKept > 0 ? t('feeNote.feeKept', { fee: f.money(feeKept, { inline: true }) }) : null,
        ]
          .filter(Boolean)
          .join(' ')

  const submit = async () => {
    if (!valid) return setErr('amount')
    if (!reason) return setErr('reason')
    if (reason === 'other' && !note.trim()) return setErr('note')
    const res = await run(
      'refund',
      { invoiceId: invoice.id, kind, amountHalalas: amount, reason, note: note.trim() || undefined, destination: canChoose ? destination : undefined },
      { success: (r) => [tt('title'), tt('body', { amount: f.money(r.refund.amountHalalas, { inline: true }), name: f.name(invoice.patient?.name), gateway: data.gateway })] },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default" className="md:max-w-[min(536px,calc(100%-2rem))]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('sub', { id: ltr(invoice.id), name: f.name(invoice.patient?.name), amount: f.money(invoice.totalHalalas, { inline: true }) })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="refund-form" className="gap-4">
          {error ? (
            <Alert variant="destructive" live>
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          ) : !data ? (
            <div className="flex flex-col gap-4" aria-busy="true" aria-label={t('loading')}>
              <Skeleton className="h-16 w-full rounded-md" />
              <Skeleton className="h-9 w-full rounded-md" />
              <Skeleton className="h-24 w-full rounded-md" />
            </div>
          ) : (
            <>
              <FieldSet data-tour="refund-kind" className="gap-0">
                <FieldLegend variant="label" className="mb-2">
                  {t('kind')}
                </FieldLegend>
                <RadioGroup
                  value={kind}
                  onValueChange={(v) => {
                    setKind(v)
                    setErr(null)
                  }}
                  className="gap-1"
                >
                  <ChoiceRow control="radio" value="partial" label={t('partial')} className="min-h-11" />
                  <ChoiceRow control="radio" value="full" label={t('full')} className="min-h-11" />
                </RadioGroup>
              </FieldSet>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field data-tour="refund-amount" className="min-w-0" data-invalid={err === 'amount' ? true : undefined}>
                  <FieldLabel htmlFor={`${id}-amount`}>{t('amount')}</FieldLabel>
                  <CurrencyInput
                    id={`${id}-amount`}
                    value={kind === 'full' ? f.money(rest, { currency: false }) : text}
                    onChange={(e) => {
                      setText(e.target.value)
                      setErr(null)
                    }}
                    disabled={kind === 'full'}
                    aria-invalid={err === 'amount' || undefined}
                    aria-describedby={`${id}-amount-help`}
                  />
                  <FieldDescription id={`${id}-amount-help`} className={err === 'amount' ? 'text-destructive' : undefined}>
                    {err === 'amount' ? te('amountRange', { max: f.money(rest, { inline: true }) }) : t('upTo', { max: f.money(rest, { currency: false }) })}
                  </FieldDescription>
                </Field>
                <Field data-tour="refund-reason" className="min-w-0" data-invalid={err === 'reason' ? true : undefined}>
                  <FieldLabel htmlFor={`${id}-reason`}>{t('reason')}</FieldLabel>
                  <ResponsiveSelect
                    id={`${id}-reason`}
                    title={t('reason')}
                    aria-label={t('reason')}
                    placeholder={t('reasonPlaceholder')}
                    value={reason}
                    onValueChange={(v) => {
                      setReason(v)
                      setErr(null)
                    }}
                    options={REFUND_REASONS.map((r) => ({ value: r, label: tf(`refundReasons.${r}`) }))}
                    invalid={err === 'reason'}
                  />
                  {err === 'reason' && <FieldDescription className="text-destructive">{te('reasonRequired')}</FieldDescription>}
                </Field>
              </div>

              {reason === 'other' && (
                <Field data-invalid={err === 'note' ? true : undefined}>
                  <FieldLabel htmlFor={`${id}-note`}>{t('note')}</FieldLabel>
                  <Textarea
                    id={`${id}-note`}
                    value={note}
                    maxLength={500}
                    placeholder={t('notePlaceholder')}
                    onChange={(e) => {
                      setNote(e.target.value)
                      setErr(null)
                    }}
                    aria-invalid={err === 'note' || undefined}
                    className="min-h-20 resize-none"
                  />
                  {err === 'note' && <FieldDescription className="text-destructive">{te('noteRequired')}</FieldDescription>}
                </Field>
              )}

              {canChoose && <DestinationField method={data.method} sex={sex} channels={invoice.patient?.channels} value={destination} onChange={setDestination} />}

              <div className="flex flex-col gap-3" aria-live="polite">
                <MoneyRow label={t('toPatient')} value={money(effect?.amount)} />
                <MoneyRow label={t('commission')} value={money(effect?.commissionReturned)} />
                <MoneyRow label={t('net')} value={money(effect?.providerCost)} strong />
              </div>

              <Alert variant="info">
                <AlertTitle className="whitespace-normal">{feeNote}</AlertTitle>
              </Alert>
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="refund-confirm" onClick={submit} disabled={pending || !data || Boolean(error)} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** The patient's channels as a sentence: «برسالة SMS وواتساب والبريد وتطبيق نبضي» / "by SMS, WhatsApp, email and the Nabdi app". */
function useChannelSentence() {
  const t = useTranslations('finance.dialogs.refund')
  const f = useFinanceFormat()
  return (channels) => {
    const keys = ['sms', 'whatsapp', 'email', 'app'].filter((k) => k === 'app' || channels?.[k] || (k !== 'email' && !channels))
    const names = keys.map((k) => t(`channelNames.${k}`))
    const list =
      f.locale === 'ar'
        ? names.map((n, i) => (i === 0 ? n : `${t('and')}${n}`)).join(' ')
        : names.length > 1
          ? `${names.slice(0, -1).join(', ')} ${t('and')} ${names[names.length - 1]}`
          : names[0]
    return t('channelsBy', { list })
  }
}

/**
 * «وين يرجع المبلغ؟» (2010:4519): DS Radio Cards, wallet first, then the original method (Tamara or the card). Never
 * shows a contact; the hint names the channels only (SMS / WhatsApp / app always, email when on file).
 */
function DestinationField({ method, sex, channels, value, onChange }) {
  const t = useTranslations('finance.dialogs.refund')
  const f = useFinanceFormat()
  const id = React.useId()
  const sentence = useChannelSentence()
  const tamara = method === 'tamara'
  const card = tamara
    ? { title: t('dest.tamara.title'), desc: t('dest.tamara.desc') }
    : { title: method && method !== 'card' ? t('dest.card.title', { method: f.method(method) }) : t('dest.card.titlePlain'), desc: t('dest.card.desc', { sex }) }
  return (
    <FieldSet className="gap-0" data-tour="refund-destination">
      <FieldLegend variant="label" className="mb-2" id={`${id}-legend`}>
        {t('destLabel')}
      </FieldLegend>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={`${id}-legend`} className="grid grid-cols-1 items-stretch gap-3 sm:grid-cols-2">
        <RadioCard value="wallet" icon="empty-wallet" title={t('dest.wallet.title')} description={t('dest.wallet.desc', { sex })} className="h-full" data-tour="refund-destination-wallet" />
        <RadioCard value="original" icon="card" title={card.title} description={card.desc} className="h-full" data-tour="refund-destination-original" />
      </RadioGroup>
      <FieldDescription className="mt-2">{t('destHint', { channels: sentence(channels) })}</FieldDescription>
    </FieldSet>
  )
}
