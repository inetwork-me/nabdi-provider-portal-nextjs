'use client'

// Review card (All 2012:54 / Awaiting 2013:1096 / Reported 2014:2216; map §2.4). Card 24 padding (16 below 768),
// gap 12, radius-xl:
//   top row: Avatar 40 (initials, anonymous → profile-circle) + name Label 16 + «service · practitioner» caption ·
//            [Reported: status Badge Soft] · stars 14 above the Hijri day + month caption (+ «باقي 43 ساعة للرد»).
//   text Body 16 (Removed: 50 % opacity) · reply block (muted, radius-lg, 12/10: «ردّ مستشفى طيبة · 3 رجب» + text) ·
//   `children` (linked refund, reason line, Nabdi note, composer) · actions row at the start side.
// Actions (as drawn, start side; AR «رد» rightmost, EN Reply first): «رد» Default sm `message-text` (or Outline
// «عدّل الرد» `edit-2`) · Outline sm «بلّغ» `warning-2` · Outline icon 32 ⋯ → ReviewMenu. Role- or state-blocked
// buttons stay visible, disabled, with the reason in a tooltip (house rule).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { RatingStars, ReportBadge, ReviewerAvatar } from '@/components/portal/reviews/shared'
import { pick } from '@/lib/format'
import { FOCUS_RING } from '@/lib/focus-param'
import { useReviewFormat } from './format'
import { useCopyLink, useReviewOverlays } from './overlays'

/** A disabled control keeps a focusable wrapper so its tooltip still reads (house rule). */
export function Gated({ reason, label, children }) {
  if (!reason) return children
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label} · ${reason}`} className="inline-flex rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
        {children}
      </span>
    </SimpleTooltip>
  )
}

/** Why the session can't reply / report this review (null = it can). */
export function useBlockers(review) {
  const t = useTranslations('reviews')
  const tc = useTranslations('common.errors')
  const replyBlocked = review.hidden ? t('errors.hidden') : !(review.can.reply || review.can.editReply) ? t('card.notOwn') : null
  const reported = Boolean(review.report) && review.report.status !== 'withdrawn'
  const reportBlocked = review.can.report ? null : review.hidden ? t('errors.hidden') : reported ? t('errors.alreadyReported') : tc('forbidden')
  return { replyBlocked, reportBlocked }
}

export function ReviewMenu({ review, tour = false }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  const overlays = useReviewOverlays()
  const copy = useCopyLink()
  const hasReply = Boolean(review.reply)
  const items = hasReply
    ? [
        { key: 'edit', label: t('menu.editReply'), icon: 'edit-2', disabled: !review.can.editReply, onSelect: () => overlays.open('edit', review) },
        { key: 'delete', label: t('menu.deleteReply'), icon: 'trash', tour: tour ? 'review-delete' : undefined, variant: 'destructive', disabled: !review.can.editReply, onSelect: () => overlays.open('delete', review) },
      ]
    : [{ key: 'reply', label: t('menu.reply'), icon: 'message-text', disabled: !review.can.reply, onSelect: () => overlays.open('reply', review) }]
  items.push(
    { key: 'report', label: t('menu.report'), icon: 'warning-2', disabled: !review.can.report, separatorBefore: true, onSelect: () => overlays.open('report', review) },
    { key: 'link', label: t('menu.copyLink'), icon: 'link', tour: tour ? 'review-copy-link' : undefined, onSelect: () => copy(review) },
  )
  const label = t('card.more', { name: f.name(review) })
  return (
    <ResponsiveMenu
      title={label}
      align="start"
      trigger={
        <Button variant="outline" size="icon-sm" aria-label={label} data-tour={tour ? 'review-more' : undefined}>
          <Icon name="more" size={16} />
        </Button>
      }
      items={items}
    />
  )
}

/** Reply / Edit reply · Report · ⋯ (All tab and Awaiting cards without the composer). onReply: inline composer. */
export function ReviewActions({ review, onReply, tour = false, replyTour = false, editTour = false }) {
  const t = useTranslations('reviews')
  const overlays = useReviewOverlays()
  const { replyBlocked, reportBlocked } = useBlockers(review)
  const hasReply = Boolean(review.reply)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Gated reason={replyBlocked} label={hasReply ? t('card.editReply') : t('card.reply')}>
        {hasReply ? (
          <Button data-tour={editTour ? 'review-edit' : undefined} variant="outline" size="sm" disabled={Boolean(replyBlocked)} onClick={() => overlays.open('edit', review)}>
            <Icon name="edit-2" size={16} />
            {t('card.editReply')}
          </Button>
        ) : (
          <Button data-tour={replyTour ? 'review-reply' : undefined} size="sm" disabled={Boolean(replyBlocked)} onClick={() => (onReply ? onReply() : overlays.open('reply', review))}>
            <Icon name="message-text" size={16} />
            {t('card.reply')}
          </Button>
        )}
      </Gated>
      <Gated reason={reportBlocked} label={t('card.report')}>
        <Button variant="outline" size="sm" data-tour={tour ? 'review-report' : undefined} disabled={Boolean(reportBlocked)} onClick={() => overlays.open('report', review)}>
          <Icon name="warning-2" size={16} />
          {t('card.report')}
        </Button>
      </Gated>
      <ReviewMenu review={review} tour={editTour} />
    </div>
  )
}

export function ReplyBlock({ review, org }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  if (!review.reply) return null
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-muted px-3 py-2.5 md:px-4">
      <span className="type-caption text-primary">
        {t('card.repliedBy', { org, date: f.date(review.reply.at) })}
        {/* Q3: late replies are allowed; the server flags them. */}
        {(review.reply.late || review.late) && <span className="text-muted-foreground"> · {t('reply.late')}</span>}
      </span>
      <p className="type-body-sm text-foreground">{pick(review.reply.text, f.locale)}</p>
    </div>
  )
}

/** The date caption under the stars; on Awaiting cards it carries the 48 h reply window. */
function DateLine({ review, withWindow }) {
  const t = useTranslations('reviews')
  const f = useReviewFormat()
  const date = f.date(review.createdAt)
  if (withWindow && review.awaiting) {
    if (review.overdue) return <span className="type-caption text-destructive">{t('card.overdue', { date })}</span>
    if (review.hoursLeft != null)
      return (
        <span className={cn('type-caption', review.windowTone === 'urgent' ? 'text-warning-soft-foreground' : 'text-muted-foreground')}>
          {t('card.window', { date, left: t('window.hoursLeft', { hours: review.hoursLeft }) })}
        </span>
      )
  }
  return <span className="type-caption text-muted-foreground">{date}</span>
}

export function ReviewCard({ review, org, withWindow = false, showStatus = false, dimmed = false, focused = false, tour = false, actions, children }) {
  const f = useReviewFormat()
  const name = f.name(review)
  const caption = f.caption(review)
  const headId = React.useId()
  return (
    <Card role="article" aria-labelledby={headId} data-review={review.id} data-focus-id={review.id} data-tour={tour ? 'review-card' : undefined} aria-current={focused || undefined} className={cn('gap-3', focused && FOCUS_RING)}>
      {/* §6d 390: below sm the stars + date (and the report badge) move under the name, one column (no truncation). */}
      <div className="flex items-start gap-3 max-sm:flex-col max-sm:gap-2">
        <div className="flex min-w-0 flex-1 items-start gap-3 max-sm:w-full">
          <ReviewerAvatar reviewer={review.reviewer} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span id={headId} className="truncate type-label text-foreground">
              {name}
            </span>
            {caption && <span className="truncate type-caption text-muted-foreground">{caption}</span>}
          </div>
        </div>
        {showStatus && review.report && <ReportBadge status={review.report.status} className="mt-0.5 shrink-0 max-sm:ms-[52px] max-sm:mt-0" />}
        <div className="flex shrink-0 flex-col items-start gap-1 max-sm:flex-row max-sm:items-center max-sm:gap-2 max-sm:ps-[52px]">
          <RatingStars value={review.rating} size={12} />
          <DateLine review={review} withWindow={withWindow} />
        </div>
      </div>
      <p className={cn('type-body text-foreground', dimmed && 'opacity-50')}>{f.text(review)}</p>
      <ReplyBlock review={review} org={org} />
      {children}
      {actions}
    </Card>
  )
}
