'use client'

// Summary grid (All 2012:54 / EN 2017:3234): 3 equal cards (16 gap, equal height; 3 across at 768 too, as drawn).
// AR right→left: Overall · Aspects · Replies (EN mirrored). Overall = RatingBreakdown (score computed, D11; bars =
// count / largest, amber); Aspects = AspectBars (value / 5, amber); Replies = 4 label/value rows + the tip caption.
// Awaiting / under review are live counts (reviewCounts); reply rate / avg time are the reviewStats snapshot.
import { useTranslations } from 'next-intl'
import { Card, CardTitle } from '@/components/ui/card'
import { AspectBars, RatingBreakdown } from '@/components/portal/rating-breakdown'
import { formatNumber } from '@/lib/format'

const ASPECTS = ['manner', 'cleanliness', 'punctuality', 'priceClarity']

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="type-body-sm text-muted-foreground">{label}</dt>
      <dd className="type-label-sm tabular-nums text-foreground">{value}</dd>
    </div>
  )
}

export function ReviewsSummary({ summary, counts }) {
  const t = useTranslations('reviews.summary')
  const dist = Object.fromEntries(summary.shares.map((s) => [s.stars, s.count]))
  return (
    <section data-tour="reviews-summary" aria-label={t('overall')} className="grid grid-cols-1 gap-4 md:grid-cols-3">
      <Card className="gap-4 max-lg:p-4">
        <CardTitle as="h2">{t('overall')}</CardTitle>
        <RatingBreakdown average={summary.avg} total={summary.count} counts={dist} />
      </Card>
      <Card className="gap-4 max-lg:p-4">
        <CardTitle as="h2">{t('aspectsTitle')}</CardTitle>
        <AspectBars items={ASPECTS.map((k) => ({ key: k, label: t(`aspects.${k}`), value: summary.aspects?.[k] ?? 0 }))} className="max-lg:gap-3" />
      </Card>
      <Card className="gap-4 max-lg:p-4">
        <CardTitle as="h2">{t('replies')}</CardTitle>
        <dl className="flex flex-col gap-3">
          <Row label={t('rate')} value={<bdi dir="ltr">{`${formatNumber(summary.replyRatePct)}%`}</bdi>} />
          <Row label={t('avgTime')} value={t('hours', { n: summary.avgReplyHours })} />
          <Row label={t('awaiting')} value={formatNumber(counts.awaiting)} />
          <Row label={t('underReview')} value={formatNumber(counts.underReview)} />
        </dl>
        <p className="type-caption text-muted-foreground">{t('tip')}</p>
      </Card>
    </section>
  )
}
