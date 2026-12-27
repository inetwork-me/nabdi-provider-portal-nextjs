'use client'

// Inline reply composer (Awaiting 2013:1345 / EN 2017:5609, D18): bordered radius-lg box, 12 padding, 10 gap:
//   «ردود جاهزة:» caption + 3 Outline sm quick replies (AR: «بنتواصل معك · اعتذار · شكر» from the right, the label
//   last, as drawn) · Textarea 96 (counter from 900) · notify Choice Row (checked, Nabdi app only, D19) · Outline «إلغاء» +
//   Default «انشر الرد» (`send-2`) at the end side, primary rightmost in AR / last in EN.
// A quick reply fills the Textarea (replaces the text). Posting runs `reply`; the card then leaves Awaiting.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { REPLY_COUNTER_FROM, replyError } from '@/lib/domain/reviews'
import { useReviewFormat } from './format'
import { ReplyCounter, useReplySubmit } from './overlays'

const QUICK = ['thanks', 'apology', 'followUp']

export function ReplyComposer({ review, sex, onCancel, autoFocus = false }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  const id = React.useId()
  const ref = React.useRef(null)
  const { submit, pending } = useReplySubmit()
  const [text, setText] = React.useState('')
  const [notifyOn, setNotifyOn] = React.useState(true)
  const [err, setErr] = React.useState(null)

  React.useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])

  const send = async () => {
    const e = replyError(text)
    if (e) {
      setErr(e)
      ref.current?.focus()
      return
    }
    await submit({ review, text, notify: notifyOn, edit: false })
  }

  return (
    <div role="group" data-tour="review-composer" aria-label={t('composer.label', { name: f.name(review) })} className="flex flex-col gap-2.5 rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        {/* N4, as drawn: EN label + Thanks · Apology · We'll follow up; AR «بنتواصل معك · اعتذار · شكر» from the right,
            then the label at the end. */}
        {f.locale !== 'ar' && (
          <span id={`${id}-quick`} className="type-caption text-muted-foreground">
            {t('composer.quickLabel')}
          </span>
        )}
        {(f.locale === 'ar' ? [...QUICK].reverse() : QUICK).map((k) => (
          <Button
            key={k}
            data-tour={k === QUICK[0] ? 'composer-quick' : undefined}
            variant="outline"
            size="sm"
            aria-describedby={`${id}-quick`}
            onClick={() => {
              setText(t(`composer.templates.${k}`))
              setErr(null)
              ref.current?.focus()
            }}
          >
            {t(`composer.quick.${k}`)}
          </Button>
        ))}
        {f.locale === 'ar' && (
          <span id={`${id}-quick`} className="type-caption text-muted-foreground">
            {t('composer.quickLabel')}
          </span>
        )}
      </div>
      <Textarea
        ref={ref}
        id={`${id}-text`}
        value={text}
        placeholder={t('composer.placeholder')}
        aria-label={t('composer.label', { name: f.name(review) })}
        aria-invalid={err ? true : undefined}
        aria-describedby={err ? `${id}-err` : undefined}
        className="resize-none"
        onChange={(e) => {
          setText(e.target.value)
          setErr(null)
        }}
      />
      {(err || text.trim().length >= REPLY_COUNTER_FROM) && (
        <div className="flex items-start justify-between gap-3">
          {err ? (
            <span id={`${id}-err`} role="alert" className="type-caption text-destructive">
              {t(`errors.${err}`)}
            </span>
          ) : (
            <span />
          )}
          <ReplyCounter text={text} />
        </div>
      )}
      <ChoiceRow
        label={t('composer.notify', { sex: sex ?? 'm' })}
        description={t('composer.notifyDesc')}
        checked={notifyOn}
        onCheckedChange={(on) => setNotifyOn(on === true)}
        className="max-lg:min-h-11"
      />
      <ActionGroup className="justify-end">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          {t('composer.cancel')}
        </Button>
        <Button size="sm" data-tour="review-send" onClick={send} disabled={pending} loading={pending}>
          <Icon name="send-2" size={16} />
          {t('composer.post')}
        </Button>
      </ActionGroup>
    </div>
  )
}
