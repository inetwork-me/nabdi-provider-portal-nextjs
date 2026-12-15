// Rating Stars (DS 134:766): Size 12 | 16 | 20 × value, bool Show value. Display only. 5 FILLED DS stars (rounded):
// filled = `warning` (amber, never gold), empty = muted-foreground 30 %; the partial star fills from the logical start
// (right in Arabic). Optional value label (Latin digits, one decimal) at the start, gap 6.
// Sizes: 12 lists · 16 cards · 20 summary. aria-label «4.6 من 5» / "4.6 out of 5". Server and client safe.
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

/** Fill of each of the 5 stars, 0…1, from the start: 4.6 → [1, 1, 1, 1, 0.6]. */
export function starFills(value) {
  const v = Math.max(0, Math.min(5, Number(value) || 0))
  return [0, 1, 2, 3, 4].map((i) => Math.round(Math.max(0, Math.min(1, v - i)) * 100) / 100)
}

/** Width of the clipped filled layer for one star, as a CSS percentage: 0.6 → "60%". */
export function partialWidth(fill) {
  return `${Math.round(Math.max(0, Math.min(1, Number(fill) || 0)) * 100)}%`
}

/** One decimal, Latin digits: 4.6 → "4.6", 5 → "5.0". */
export function ratingValueText(value) {
  return (Math.round((Number(value) || 0) * 10) / 10).toFixed(1)
}

const LABEL = { 12: 'type-label-xs', 16: 'type-label-sm', 20: 'type-label' }

// The DS star (rounded corners, drawn in the DS file, 20×20 viewBox), filled with currentColor.
const STAR_D =
  'M8.52269 3.55189C9.06924 2.23782 10.9308 2.23782 11.4773 3.55189L12.2697 5.45709C12.5001 6.01106 13.0211 6.38957 13.6192 6.43752L15.676 6.60242C17.0947 6.71615 17.6699 8.48656 16.589 9.41243L15.022 10.7548C14.5663 11.1451 14.3673 11.7576 14.5065 12.3412L14.9853 14.3483C15.3155 15.7326 13.8095 16.8268 12.5949 16.085L10.834 15.0094C10.322 14.6967 9.67802 14.6967 9.16599 15.0094L7.40506 16.085C6.19051 16.8268 4.6845 15.7326 5.01472 14.3483L5.49349 12.3412C5.6327 11.7576 5.43371 11.1451 4.97805 10.7548L3.41096 9.41243C2.33011 8.48656 2.90535 6.71615 4.32399 6.60242L6.38082 6.43752C6.97888 6.38957 7.49986 6.01106 7.73027 5.45709L8.52269 3.55189Z'

function Star({ size, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" className={cn('block shrink-0', className)}>
      <path d={STAR_D} />
    </svg>
  )
}

export function RatingStars({ value = 0, size = 16, showValue = false, label, className }) {
  const t = useTranslations('common.rating')
  const px = size === 12 || size === 20 ? size : size < 14 ? 12 : size > 18 ? 20 : 16
  const text = ratingValueText(value)
  const n = Number(text)
  const aria = label ?? t('aria', { value: Number.isInteger(n) ? String(n) : text })
  return (
    <span role="img" aria-label={aria} data-slot="rating-stars" className={cn('inline-flex items-center gap-1.5', className)}>
      {showValue && (
        <bdi dir="ltr" aria-hidden="true" className={cn('tabular-nums text-foreground', LABEL[px])}>
          {text}
        </bdi>
      )}
      <span aria-hidden="true" className={cn('inline-flex items-center', px === 20 ? 'gap-1' : 'gap-0.5')}>
        {starFills(value).map((f, i) => (
          <span key={i} className="relative inline-flex shrink-0" style={{ width: px, height: px }}>
            <Star size={px} className={f === 1 ? 'text-warning' : 'text-muted-foreground/30'} />
            {f > 0 && f < 1 && (
              <span className="absolute inset-y-0 start-0 flex justify-start overflow-hidden" style={{ width: partialWidth(f) }}>
                <Star size={px} className="text-warning" />
              </span>
            )}
          </span>
        ))}
      </span>
    </span>
  )
}
