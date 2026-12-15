// Rating stars on a review card (map §2.4): 5 iconsax outline `star-1`, filled ones in the `warning` token (amber,
// never gold), the rest muted; fills from the logical start (right in Arabic). aria-label «4 من 5» (or `label`, e.g. the
// exact average «4.7 من 5» on the Dashboard). Server and client safe.
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

export function RatingStars({ value = 0, size = 16, label, className }) {
  const locale = useLocale()
  const n = Math.max(0, Math.min(5, Math.round(Number(value) || 0)))
  return (
    <span role="img" aria-label={label ?? (locale === 'ar' ? `${n} من 5` : `${n} out of 5`)} className={cn('inline-flex items-center gap-0.5', className)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star-1" size={size} aria-hidden="true" className={cn('shrink-0', i <= n ? 'text-warning' : 'text-muted-foreground/40')} />
      ))}
    </span>
  )
}
