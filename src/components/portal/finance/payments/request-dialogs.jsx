'use client'

// Patient refund requests (map §2.3, §7.4):
//   ApproveRefundAlert (AR 2010:4696 / EN 2011:17545, 464 wide): «توافق على استرداد 150.00 ر.س لمنيرة الغامدي؟» + the
//     effect «يرجع لمدى خلال 5 إلى 10 أيام عمل، وينقص صافيك 135.00 ر.س …» (cost computed from the refund check, D4:
//     held money costs 0 → bodyHeld). «تراجع» (Outline) + «وافق واسترد» (Default) → POST finance/approve-refund →
//     toast «وافقت على الاسترداد» «منيرة الغامدي · 150.00 ر.س · بلّغناها».
//   DeclineRefundDialog (AR 2010:4778 / EN 2011:17569, 536 wide): Reason Select (fully delivered · after the deadline ·
//     other; base copy) + Message to the patient (Textarea, required) + Warning alert (dispute → Nabdi, 2 working days).
//     «إلغاء» + Destructive «ارفض الطلب» → POST finance/decline-refund → toast info «انرفض الطلب».
// request: paymentsTab().requests[i] (+ patient.sex).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { DECLINE_REASONS } from '@/lib/domain/finance'
import { Alert, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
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
import { sexOf, useFinanceFormat } from '@/components/portal/finance/invoices/format'
import { useRefundCheck } from './refund-dialog'
import { refundEffect } from './refund-math'

export function ApproveRefundAlert({ request, open, onOpenChange }) {
  const t = useTranslations('finance.dialogs.approve')
  const tr = useTranslations('finance.refunds')
  const tt = useTranslations('finance.toasts.approved')
  const f = useFinanceFormat()
  const { run, pending } = useModuleAction('finance')
  const { data, error } = useRefundCheck(request?.invoiceId, open)
  if (!request) return null
  const sex = sexOf(request.patient)
  const name = f.name(request.patient?.name)
  const amount = data ? Math.min(request.amountHalalas, data.refundable) : request.amountHalalas
  const effect = data ? refundEffect(data, amount) : null
  const method = data?.method ?? 'card'

  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('approve-refund', { requestId: request.id }, { success: [tt('title'), tt('body', { name, amount: f.money(amount, { inline: true }), sex })] })
    if (res) onOpenChange?.(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title', { amount: f.money(request.amountHalalas, { inline: true }), name })}</AlertDialogTitle>
          <AlertDialogDescription asChild={!effect && !error}>
            {error ? (
              error
            ) : effect ? (
              t(effect.providerCost > 0 ? 'body' : 'bodyHeld', {
                name,
                sex,
                dest: t('dest', { method, sex }),
                eta: tr('eta', { key: data.etaKey }),
                cost: f.money(effect.providerCost, { inline: true }),
              })
            ) : (
              <span className="flex flex-col gap-2" aria-busy="true" aria-label={t('loading')}>
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('back')}</AlertDialogCancel>
          <AlertDialogAction data-tour="refund-approve-confirm" onClick={confirm} disabled={pending || !data || Boolean(error)}>
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function DeclineRefundDialog({ request, open, onOpenChange }) {
  const t = useTranslations('finance.dialogs.decline')
  const te = useTranslations('finance.errors')
  const tt = useTranslations('finance.toasts.declined')
  const tf = useTranslations('finance')
  const f = useFinanceFormat()
  const id = React.useId()
  const { run, pending } = useModuleAction('finance')
  const [reason, setReason] = React.useState('')
  const [message, setMessage] = React.useState('')
  const [err, setErr] = React.useState(null)
  const [last, setLast] = React.useState(null)
  const k = open ? request?.id : null
  if (k !== last) {
    setLast(k)
    if (k) {
      setReason('')
      setMessage('')
      setErr(null)
    }
  }
  if (!request) return null
  const sex = sexOf(request.patient)
  const name = f.name(request.patient?.name)

  const submit = async () => {
    if (!reason) return setErr('reason')
    if (!message.trim()) return setErr('message')
    const res = await run('decline-refund', { requestId: request.id, reason, message: message.trim() }, { success: [tt('title'), tt('body', { name })], tone: 'info' })
    if (res) onOpenChange?.(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default" className="md:max-w-[min(536px,calc(100%-2rem))]">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('sub', { name, amount: f.money(request.amountHalalas, { inline: true }) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="decline-reason" data-invalid={err === 'reason' ? true : undefined}>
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
              options={DECLINE_REASONS.map((r) => ({ value: r, label: tf(`declineReasons.${r}`) }))}
              invalid={err === 'reason'}
            />
            {err === 'reason' && <FieldDescription className="text-destructive">{te('reasonRequired')}</FieldDescription>}
          </Field>
          <Field data-tour="decline-message" data-invalid={err === 'message' ? true : undefined}>
            <FieldLabel htmlFor={`${id}-msg`}>{t('message', { sex })}</FieldLabel>
            <Textarea
              id={`${id}-msg`}
              value={message}
              maxLength={500}
              placeholder={t('messagePlaceholder', { sex })}
              onChange={(e) => {
                setMessage(e.target.value)
                setErr(null)
              }}
              aria-invalid={err === 'message' || undefined}
              className="min-h-24 resize-none"
            />
            {err === 'message' && <FieldDescription className="text-destructive">{te('messageRequired')}</FieldDescription>}
          </Field>
          <Alert variant="warning">
            <AlertTitle className="whitespace-normal">{t('dispute', { sex })}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button variant="destructive" data-tour="decline-submit" onClick={submit} disabled={pending} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
