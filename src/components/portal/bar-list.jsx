// Bar list (map §10, Statements «الإيراد حسب الخدمة» / «حسب قناة الحجز»): label + amount on one line, a 6-px muted
// track with a fill from the logical start (right in Arabic), width = value / max (first row 100 %). Colour per row:
// `chart-1` by default, or a series colour (`chart-1` Nabdi · `chart-2` Online · `chart-3` Walk-in). One chart per card.
// rows: [{ key, label, amount (halalas), ratio (0–1), color? ('chart-1'|'chart-2'|'chart-3') }]. Server and client safe.
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/money'

const FILL = { 'chart-1': 'bg-chart-1', 'chart-2': 'bg-chart-2', 'chart-3': 'bg-chart-3' }

export function BarList({ rows = [], color = 'chart-1', className }) {
  const locale = useLocale()
  return (
    <ul className={cn('flex flex-col gap-4', className)}>
      {rows.map((r) => (
        <li key={r.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-foreground">{r.label}</span>
            <bdi className="whitespace-nowrap font-medium tabular-nums">{formatMoney(r.amount, locale)}</bdi>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div className={cn('h-full rounded-full', FILL[r.color ?? color] ?? FILL['chart-1'])} style={{ width: `${Math.round(Math.max(0, Math.min(1, r.ratio ?? 0)) * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
