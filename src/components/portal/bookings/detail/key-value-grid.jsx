// Key-value grid (Booking detail «تفاصيل الحجز» 27:9252; WAVE2_MAP §8.8): 3 columns from lg (2 below: 768 frame 27:9586), label Caption muted
// over value Label, optional sub-line Caption muted (e.g. the Gregorian date, LTR). A <dl> for screen readers.
import { cn } from '@/lib/utils'

/** items: [{ key, label, value, sub?, subLtr? }] */
export function KeyValueGrid({ items, className }) {
  return (
    <dl className={cn('grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-3', className)}>
      {items.map((it) => (
        <div key={it.key} className="flex min-w-0 flex-col gap-1">
          <dt className="type-caption text-muted-foreground">{it.label}</dt>
          <dd className="flex flex-col gap-0.5">
            <span className="type-label-sm text-foreground">{it.value}</span>
            {it.sub && (
              <span className="type-caption text-muted-foreground">
                {it.subLtr ? <bdi dir="ltr">{it.sub}</bdi> : it.sub}
              </span>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )
}
