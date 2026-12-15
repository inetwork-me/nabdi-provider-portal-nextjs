'use client'

// Record cash dialog (38:20006 / EN 41:25775, WAVE2_MAP §3.2). DS Dialog sm (Bottom Sheet below md):
//   «سجّل دفع كاش» · «الحالة NB-C-2207 · محمد القحطاني» · Input «المبلغ المستلم (ر.س)» (prefilled with the
//   plan total) · Select «استلمه» (cashReceiversFor: branch staff with pay-at-clinic) · info Alert «عمولة نبضي 259.00 ر.س
//   تنضاف على فاتورتك الشهرية» · «تراجع» · «سجّل الدفع». The amount must equal the plan total (server amountMismatch).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatAmount, formatMoney } from '@/lib/money'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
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
import { parseRiyals } from './case-format'

/** onConfirm({ amountHalalas, receivedBy }) → Promise<{ ok, error? }>. */
export function RecordCashDialog({ open, onOpenChange, caseId, patientName, totalHalalas, commissionHalalas, receivers = [], defaultReceiver, onConfirm, pending, errorText }) {
  const t = useTranslations('bookings.dialogs.recordCash')
  const locale = useLocale()
  const id = React.useId()
  const initial = () => formatAmount(totalHalalas)
  const [amount, setAmount] = React.useState(initial)
  const [receivedBy, setReceivedBy] = React.useState(defaultReceiver ?? receivers[0]?.id ?? '')
  const [error, setError] = React.useState(null)

  const handleOpenChange = (next) => {
    if (next) {
      setAmount(initial())
      setReceivedBy(defaultReceiver ?? receivers[0]?.id ?? '')
      setError(null)
    }
    onOpenChange?.(next)
  }

  const halalas = parseRiyals(amount)
  const amountOk = !Number.isNaN(halalas) && halalas === totalHalalas
  const submit = async () => {
    if (Number.isNaN(halalas) || halalas !== totalHalalas) {
      setError(errorText?.('amountMismatch'))
      return
    }
    const res = await onConfirm?.({ amountHalalas: halalas, receivedBy })
    if (res?.error) setError(errorText?.(res.error))
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {t('description', { id: `\u2066${caseId}\u2069`, name: patientName })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <Field data-tour="cash-amount" data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor={`${id}-amount`}>{t('amount')}</FieldLabel>
            {/* As drawn (Record cash): a plain DS Input at the logical start, no «ر.س» add-on (the label names the unit). */}
            <Input
              id={`${id}-amount`}
              inputMode="decimal"
              autoComplete="off"
              className="text-start tabular-nums"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value)
                setError(null)
              }}
              aria-invalid={error || (amount && !amountOk) ? true : undefined}
              aria-describedby={error ? `${id}-err` : undefined}
            />
            {error && (
              <span id={`${id}-err`} role="alert" className="type-caption text-destructive">
                {error}
              </span>
            )}
          </Field>
          <Field>
            <FieldLabel id={`${id}-recv-label`} htmlFor={`${id}-recv`}>
              {t('receivedBy')}
            </FieldLabel>
            <ResponsiveSelect
              id={`${id}-recv`}
              value={receivedBy}
              onValueChange={setReceivedBy}
              title={t('receivedBy')}
              aria-label={t('receivedBy')}
              options={receivers.map((r) => ({ value: r.id, label: pick(r.name, locale) }))}
            />
          </Field>
          <Alert variant="info">
            <AlertTitle>{t('commission', { amount: formatMoney(commissionHalalas, locale, { inline: true }) })}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="cash-confirm" onClick={submit} disabled={!receivedBy || pending} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
