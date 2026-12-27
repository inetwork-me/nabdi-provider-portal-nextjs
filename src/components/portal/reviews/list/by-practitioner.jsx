'use client'

// «حسب الطبيب والممارس» (All 2012:54; 340 wide side column at 1440, full width after «اعرض المزيد» below 1024).
// Rows: «name · specialty» Label sm + «214 تقييم» caption at the start, amber `star-1` + avg at the end; then the
// rule note «ما تقدرون تحذفون تقييم…». Rows come from reviewStats.byPractitioner (D12; a doctor sees own only).
import { useLocale, useTranslations } from 'next-intl'
import { Card, CardTitle } from '@/components/ui/card'
import { Rating } from '@/components/portal/rating'
import { pick } from '@/lib/format'

export function ByPractitionerCard({ rows = [], className, tour }) {
  const t = useTranslations('reviews.byDoctor')
  const locale = useLocale()
  return (
    <Card data-tour={tour} className={className ? `gap-4 ${className}` : 'gap-4'}>
      <CardTitle as="h2">{t('title')}</CardTitle>
      {rows.length > 0 && (
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate type-label-sm text-foreground">{[pick(r.name, locale), pick(r.specialty, locale)].filter(Boolean).join(' · ')}</span>
                <span className="type-caption text-muted-foreground">{t('count', { n: r.count })}</span>
              </div>
              <Rating value={r.avg} className="shrink-0 type-label-sm text-foreground" />
            </li>
          ))}
        </ul>
      )}
      <p className="type-caption text-muted-foreground">{t('note')}</p>
    </Card>
  )
}
