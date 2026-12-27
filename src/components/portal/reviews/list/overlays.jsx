'use client'

// Reviews overlays (builder C, Wave 5; map §2.4 overlays, D18): one provider per page, opened from the cards, the ⋯
// menu and the Reported cards.
//   ReplyDialog      «رد على فهد س.» (AR 2015:2529 / EN 2017:10238): quote, «ردك» Textarea + helper, notify Choice Row
//                    (Nabdi app only, D19), info note; Cancel + «انشر الرد». Edit mode = the same dialog, prefilled
//                    («عدّل ردك على …», «احفظ التعديل») → edit-reply.
//   ReportDialog     «بلّغ عن تقييم» (2015:2663 / 2017:10309): 5 radio Choice Rows (first selected), details Input
//                    (required for «سبب ثاني», map §7.6), note; Cancel + «أرسل البلاغ».
//   DeleteReplyAlert «تحذف ردك على ريم ع.؟» (2015:2849 / 2017:10413): destructive AlertDialog, «تراجع» + «احذف الرد».
//   useReplySubmit, useCopyLink, useWithdraw: the shared action calls (toasts as drawn, 2015:3310…3404).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { notify } from '@/components/nabdi/notify'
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
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { RatingStars } from '@/components/portal/reviews/shared'
import { REPLY_COUNTER_FROM, REPLY_MAX, REPORT_DETAILS_MAX, REPORT_REASONS, replyError } from '@/lib/domain/reviews'
import { pick } from '@/lib/format'
import { useReviewFormat } from './format'

const Ctx = React.createContext(null)
export const useReviewOverlays = () => React.useContext(Ctx)

/* ---------------- shared action calls ---------------- */

/** reply / edit-reply with the drawn toasts. → the action result or null. */
export function useReplySubmit() {
  const t = useTranslations('reviews')
  const { run, pending } = useModuleAction('reviews')
  const submit = React.useCallback(
    ({ review, text, notify: notifyOn, edit }) =>
      run(edit ? 'edit-reply' : 'reply', { id: review.id, text: text.trim(), notify: notifyOn }, {
        // The server lists the notices it sent (`notified`, [] when the patient wasn't told); the checkbox is the fallback.
        success: (r) => [
          edit ? t('toastsExtra.edited') : t('toasts.reply.title'),
          (Array.isArray(r?.notified) ? r.notified.length > 0 : notifyOn) ? t('toasts.reply.body') : t('toasts.reply.bodyNoNotify'),
        ],
      }),
    [run, t],
  )
  return { submit, pending }
}

export function useCopyLink() {
  const t = useTranslations('reviews')
  return React.useCallback(
    async (review) => {
      try {
        await navigator.clipboard.writeText(review.link)
        notify.success(t('toasts.link.title'), { description: t('toasts.link.body') })
      } catch {
        notify.error(t('toastsExtra.linkFailed'))
      }
    },
    [t],
  )
}

export function useWithdraw() {
  const t = useTranslations('reviews')
  const { run, pending } = useModuleAction('reviews')
  const withdraw = React.useCallback(
    (review) => run('withdraw-report', { id: review.id }, { success: [t('toasts.withdrawn.title'), t('toasts.withdrawn.body')], tone: 'info' }),
    [run, t],
  )
  return { withdraw, pending }
}

/* ---------------- reply text fields (dialog + inline composer) ---------------- */

/** Counter shows from 900 characters (map §7.6). */
export function ReplyCounter({ text }) {
  const t = useTranslations('reviews.composer')
  const n = text.trim().length
  if (n < REPLY_COUNTER_FROM) return null
  return (
    <span aria-live="polite" className={n > REPLY_MAX ? 'type-caption tabular-nums text-destructive' : 'type-caption tabular-nums text-muted-foreground'}>
      <bdi dir="ltr">{t('counter', { n, max: REPLY_MAX })}</bdi>
    </span>
  )
}

/** Reset local state each time `open` turns on (keyed by the review). */
function useOnOpen(open, key, reset) {
  const [last, setLast] = React.useState(null)
  const k = open ? key : null
  if (k !== last) {
    setLast(k)
    if (k) reset()
  }
}

/* ---------------- Reply / Edit reply ---------------- */

export function ReplyDialog({ review, sex, edit = false, open, onOpenChange }) {
  const t = useTranslations('reviews')
  const td = useTranslations('reviews.dialogs.reply')
  const f = useReviewFormat()
  const id = React.useId()
  const { submit, pending } = useReplySubmit()
  const [text, setText] = React.useState('')
  const [notifyOn, setNotifyOn] = React.useState(true)
  const [err, setErr] = React.useState(null)

  useOnOpen(open, review?.id, () => {
    setText(edit && review?.reply ? pick(review.reply.text, f.locale) : '')
    setNotifyOn(!edit)
    setErr(null)
  })
  if (!review) return null
  const name = f.name(review)
  const sub = [f.caption(review), f.date(review.createdAt)].filter(Boolean).join(' · ')

  const send = async () => {
    const e = replyError(text)
    if (e) return setErr(e)
    const res = await submit({ review, text, notify: notifyOn, edit })
    if (res) onOpenChange?.(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? td('editTitle', { name }) : td('title', { name })}</ResponsiveDialogTitle>
          {sub && <ResponsiveDialogDescription>{sub}</ResponsiveDialogDescription>}
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <figure className="flex flex-col gap-1.5 rounded-lg bg-muted px-4 py-3">
            <RatingStars value={review.rating} size={12} />
            <blockquote className="type-body-sm text-foreground">{f.text(review)}</blockquote>
          </figure>
          <Field data-tour="reply-text" data-invalid={err ? true : undefined}>
            <FieldLabel htmlFor={`${id}-text`}>{td('label')}</FieldLabel>
            <Textarea
              id={`${id}-text`}
              value={text}
              placeholder={t('composer.placeholder')}
              aria-invalid={err ? true : undefined}
              aria-describedby={`${id}-help`}
              className="resize-none"
              onChange={(e) => {
                setText(e.target.value)
                setErr(null)
              }}
            />
            <div className="flex items-start justify-between gap-3">
              <FieldDescription id={`${id}-help`} className="type-caption">
                {err ? (
                  <span role="alert" className="text-destructive">
                    {t(`errors.${err}`)}
                  </span>
                ) : (
                  td('helper')
                )}
              </FieldDescription>
              <ReplyCounter text={text} />
            </div>
          </Field>
          <ChoiceRow
            label={t('composer.notify', { sex: sex ?? 'm' })}
            description={t('composer.notifyDesc')}
            checked={notifyOn}
            onCheckedChange={(on) => setNotifyOn(on === true)}
            className="max-lg:min-h-11"
          />
          <Alert variant="info">
            <AlertTitle className="font-normal">{td('note')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="reply-post" onClick={send} disabled={pending} loading={pending}>
            {edit ? td('save') : td('post')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Report ---------------- */

export function ReportDialog({ review, open, onOpenChange }) {
  const t = useTranslations('reviews')
  const td = useTranslations('reviews.dialogs.report')
  const f = useReviewFormat()
  const id = React.useId()
  const { run, pending } = useModuleAction('reviews')
  const [reason, setReason] = React.useState(REPORT_REASONS[0])
  const [details, setDetails] = React.useState('')
  const [err, setErr] = React.useState(false)

  useOnOpen(open, review?.id, () => {
    setReason(REPORT_REASONS[0])
    setDetails('')
    setErr(false)
  })
  if (!review) return null
  const sub = [f.name(review), pick(review.service, f.locale) || (review.verified ? '' : t('card.noVisit')), f.date(review.createdAt)].filter(Boolean).join(' · ')
  const needDetails = reason === 'other'

  const send = async () => {
    if (needDetails && !details.trim()) return setErr(true)
    const body = { id: review.id, reason }
    if (details.trim()) body.details = details.trim().slice(0, REPORT_DETAILS_MAX)
    const res = await run('report', body, { success: [t('toasts.report.title'), t('toasts.report.body')], tone: 'info' })
    if (res) onOpenChange?.(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{sub}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <FieldSet data-tour="report-reason" className="gap-0">
            <FieldLegend variant="label" className="mb-2">
              {td('group')}
            </FieldLegend>
            <RadioGroup
              value={reason}
              onValueChange={(v) => {
                setReason(v)
                setErr(false)
              }}
              aria-label={td('group')}
              className="gap-1"
            >
              {REPORT_REASONS.map((r) => (
                <ChoiceRow key={r} control="radio" value={r} label={t(`reportReasons.${r}`)} className="min-h-8 max-lg:min-h-11" />
              ))}
            </RadioGroup>
          </FieldSet>
          <Field data-invalid={err ? true : undefined}>
            <FieldLabel htmlFor={`${id}-details`}>{needDetails ? td('detailsRequired') : td('details')}</FieldLabel>
            <Input
              id={`${id}-details`}
              value={details}
              maxLength={REPORT_DETAILS_MAX}
              placeholder={td('detailsPlaceholder')}
              aria-invalid={err ? true : undefined}
              aria-required={needDetails || undefined}
              onChange={(e) => {
                setDetails(e.target.value)
                setErr(false)
              }}
            />
            {err && (
              <span role="alert" className="type-caption text-destructive">
                {t('errors.detailsRequired')}
              </span>
            )}
          </Field>
          <Alert variant="default" icon="info-circle">
            <AlertTitle className="font-normal">{td('note')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="report-send" onClick={send} disabled={pending} loading={pending}>
            {td('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Delete reply ---------------- */

export function DeleteReplyAlert({ review, open, onOpenChange }) {
  const t = useTranslations('reviews')
  const td = useTranslations('reviews.dialogs.deleteReply')
  const f = useReviewFormat()
  const { run, pending } = useModuleAction('reviews')
  if (!review) return null
  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('delete-reply', { id: review.id }, { success: [t('toasts.deleted.title'), t('toasts.deleted.body')] })
    if (res) onOpenChange?.(false)
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <AlertDialogContent size="md" tone="destructive">
        <AlertDialogHeader>
          <AlertDialogTitle>{td('title', { name: f.name(review) })}</AlertDialogTitle>
          <AlertDialogDescription>{td('body')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{td('back')}</AlertDialogCancel>
          <AlertDialogAction data-tour="delete-reply-confirm" onClick={confirm} disabled={pending}>
            {td('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ---------------- provider ---------------- */

/**
 * <ReviewOverlaysProvider extras={{ [id]: { sex } }}> … useReviewOverlays().open('reply' | 'edit' | 'report' | 'delete', review)
 * Each kind keeps its own open flag so the closing animation of one overlay never fights the next one.
 */
export function ReviewOverlaysProvider({ extras = {}, children }) {
  // kind stays set while the overlay animates out (open = false), so its title doesn't change mid-close.
  const [state, setState] = React.useState({ kind: null, review: null, open: false })
  const open = React.useCallback((kind, review) => setState({ kind, review, open: true }), [])
  const close = React.useCallback(() => setState((s) => ({ ...s, open: false })), [])
  const value = React.useMemo(() => ({ open }), [open])
  const { kind, review: r } = state
  const is = (...k) => state.open && k.includes(kind)
  const onOpenChange = (o) => !o && close()
  return (
    <Ctx.Provider value={value}>
      {children}
      <ReplyDialog review={r} sex={r ? extras[r.id]?.sex : null} edit={kind === 'edit'} open={is('reply', 'edit')} onOpenChange={onOpenChange} />
      <ReportDialog review={r} open={is('report')} onOpenChange={onOpenChange} />
      <DeleteReplyAlert review={r} open={is('delete')} onOpenChange={onOpenChange} />
    </Ctx.Provider>
  )
}
