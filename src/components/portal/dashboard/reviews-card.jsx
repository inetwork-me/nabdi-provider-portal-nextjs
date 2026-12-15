'use client'

// «التقييمات» (Reviews 56:5908; map §2.5, Q14): big average + 5 amber stars + «من 1,284 تقييم», the newest review on a
// muted panel («سلمى ش. · 4 رجب» + stars, text clamped to 3 lines), 3 rows (reply rate · awaiting your reply · under
// Nabdi review). Foot outline «ردّ على التقييمات» (message-text) → /reviews?tab=awaiting. Numbers = reviewSummary.
import { useTranslations } from 'next-intl'
import { formatNumber } from '@/lib/format'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { RatingStars } from '@/components/portal/reviews/shared'
import { CardFoot, CardHead, DashCard, useDashFormat } from './card-bits'

export function SummaryRow({ label, value }) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 type-body-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums text-foreground">
        <bdi>{value}</bdi>
      </span>
    </div>
  )
}

export function ReviewsCard({ reviews }) {
  const t = useTranslations('dashboard.reviews')
  const f = useDashFormat()
  const r = reviews.newest
  const avg = Number(reviews.avg ?? 0).toFixed(1)
  return (
    <DashCard data-slot="dashboard-reviews" aria-labelledby="dash-reviews">
      <CardHead id="dash-reviews" title={t('title')} />
      <div className="flex items-center gap-3">
        <span className="type-h1 tabular-nums text-foreground">
          <bdi>{avg}</bdi>
        </span>
        <span className="flex flex-col gap-0.5">
          <RatingStars value={reviews.avg} label={t('stars', { value: avg })} />
          <span className="type-caption text-muted-foreground">{t('from', { count: formatNumber(reviews.count) })}</span>
        </span>
      </div>
      {r && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-muted p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="type-caption text-muted-foreground">{t('latest', { name: f.pick(r.reviewer?.name), date: f.dayShort(r.createdAt) })}</span>
            <RatingStars value={r.rating} size={12} label={t('stars', { value: r.rating })} />
          </div>
          <p className="line-clamp-3 type-body-sm text-foreground">{f.pick(r.text)}</p>
        </div>
      )}
      <div className="flex flex-col">
        <SummaryRow label={t('replyRate')} value={`${reviews.replyRatePct ?? 0}%`} />
        <SummaryRow label={t('awaiting')} value={reviews.awaiting ?? 0} />
        <SummaryRow label={t('underReview')} value={reviews.underReview ?? 0} />
      </div>
      <CardFoot>
        <Button variant="outline" size="sm" asChild>
          <Link href="/reviews?tab=awaiting">
            <Icon name="message-text" size={16} />
            {t('reply')}
          </Link>
        </Button>
      </CardFoot>
    </DashCard>
  )
}
