'use client'

// Issue dialog «عندي ملاحظة على التسوية» (AR 2010:5101 / EN 2011:17726; map §2.1, §7.1). Select «وش الملاحظة؟»
// (4 types; «جلسة ناقصة من التسوية» drawn, the rest builder copy) · Textarea «التفاصيل» (1–500, counter) · info Alert
// (never holds the transfer) · Cancel / Send. POST finance/report-issue → toast «وصلت ملاحظتك» «نرد خلال يوم عمل».
// Errors: weekOpen (409) / detailsRequired (422) from the server, shown as toasts by useModuleAction.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { ISSUE_TYPES } from '@/lib/domain/finance'
import { formatMoney } from '@/lib/money'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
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
import { hijriRange } from '../top/format'

const MAX = 500

/** week: weekRow ({ week, end, net }). */
export function IssueDialog({ week, open, onOpenChange }) {
  const t = useTranslations('finance')
  const td = useTranslations('finance.dialogs.issue')
  const locale = useLocale()
  const id = React.useId()
  const { run, pending } = useModuleAction('finance')
  const [type, setType] = React.useState(undefined)
  const [details, setDetails] = React.useState('')
  const [err, setErr] = React.useState(null)
  const [last, setLast] = React.useState(false)
  if (open !== last) {
    setLast(open)
    if (open) {
      setType(undefined)
      setDetails('')
      setErr(null)
    }
  }
  if (!week) return null

  const submit = async () => {
    if (!type) return setErr('type')
    if (!details.trim()) return setErr('details')
    const res = await run('report-issue', { week: week.week, type, details: details.trim() }, { success: [t('toasts.issue.title'), t('toasts.issue.body')] })
    if (res) onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            {td('desc', { range: hijriRange(week.week, week.end, locale, t), amount: formatMoney(week.net, locale, { inline: true }) })}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="issue-type" data-invalid={err === 'type' ? true : undefined}>
            <FieldLabel htmlFor={`${id}-type`}>{td('type')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-type`}
              title={td('type')}
              aria-label={td('type')}
              placeholder={td('typePlaceholder')}
              value={type}
              onValueChange={(v) => {
                setType(v)
                setErr(null)
              }}
              options={ISSUE_TYPES.map((k) => ({ value: k, label: t(`issueTypes.${k}`) }))}
              invalid={err === 'type'}
            />
            {err === 'type' && <FieldError>{td('typeRequired')}</FieldError>}
          </Field>
          <Field data-tour="issue-details" data-invalid={err === 'details' ? true : undefined}>
            <FieldLabel htmlFor={`${id}-details`}>{td('details')}</FieldLabel>
            <Textarea
              id={`${id}-details`}
              value={details}
              maxLength={MAX}
              rows={4}
              placeholder={td('detailsPlaceholder')}
              aria-invalid={err === 'details' || undefined}
              aria-describedby={`${id}-count`}
              className="resize-none"
              onChange={(e) => {
                setDetails(e.target.value)
                setErr(null)
              }}
            />
            {err === 'details' ? (
              <FieldError>{t('errors.detailsRequired')}</FieldError>
            ) : (
              <FieldDescription id={`${id}-count`} className="text-end tabular-nums">
                {td('counter', { n: details.length })}
              </FieldDescription>
            )}
          </Field>
          <Alert variant="info">
            <AlertDescription className="text-info-soft-foreground">{td('note')}</AlertDescription>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="issue-send" onClick={submit} loading={pending} disabled={pending}>
            {td('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
