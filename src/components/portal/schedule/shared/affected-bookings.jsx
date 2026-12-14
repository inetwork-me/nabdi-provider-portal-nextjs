'use client'

// Affected bookings box (Review leave 3.2; reusable for holidays / conflicts): bordered box radius 10, muted head row
// «المواعيد المتأثرة» + Badge Soft Warning «6 مواعيد», rows patient — «الأحد 11 رجب · 9:00 ص» (border-t, 12×10),
// then «و3 مواعيد ثانية» (primary text 12) when more than `max`. Rows link to /bookings/<id> (map §5.8).
// Props: { rows: leaveImpact().rows, title, countLabel (e.g. t('…', { n, m })), moreLabel(n) → string, max = 3 }
// Copy is passed in by the caller (builder B owns schedule.dialogs.reviewLeave.*). Patients carry names only.
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'
import { pick } from '@/lib/format'
import { useBookingFormat } from '@/components/portal/bookings/requests/format'

export function AffectedBookings({ rows = [], title, countLabel, moreLabel, max = 3 }) {
  const locale = useLocale()
  const f = useBookingFormat()
  const shown = rows.slice(0, max)
  const more = rows.length - shown.length
  return (
    <div className="overflow-hidden rounded-[10px] border border-border">
      <div className="flex items-center justify-between gap-2 bg-muted px-3 py-2.5">
        <span className="text-sm font-medium text-foreground">{title}</span>
        <Badge variant="warning" tone="soft">{countLabel}</Badge>
      </div>
      {shown.map((r) => (
        <Link key={r.id} href={`/bookings/${r.id}`} className="flex items-center justify-between gap-3 border-t border-border px-3 py-2.5 text-sm outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span className="font-medium text-foreground">{pick(r.patient?.name, locale)}</span>
          <span className="type-caption text-muted-foreground">{f.when(r.startsAt)}</span>
        </Link>
      ))}
      {more > 0 && moreLabel ? <div className="border-t border-border px-3 py-2.5 text-xs text-primary">{moreLabel(more)}</div> : null}
    </div>
  )
}
