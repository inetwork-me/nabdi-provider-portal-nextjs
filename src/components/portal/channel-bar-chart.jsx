'use client'

// Stacked channel bar chart (composition C8; Dashboard «الحجوزات آخر 7 أيام» 56:5612, EN 61:6721).
// Card p-6 gap-4: head = title (Title) + total (Label sm muted) at the end; legend (dot 10 + Caption muted with the
// share %); 7 columns justify-between, each w-9 with a 255-high track, a 28-wide bar stacked bottom→top
// chart-1 Nabdi / chart-2 Online / chart-3 Walk-in, top segment rounded-t-md, the day total (Caption) on top.
// Day label (Caption muted) under the track; today's label text-primary. Closed day: no bar, «مقفل» in place of
// the total. Data oldest → newest: DOM order, so RTL puts the oldest on the right. No axes or gridlines (as drawn).
// Never gold. Tooltip per column (not drawn; DS Tooltip). Equal height: Card is h-full, the footer is pinned down.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { formatNumber } from '@/lib/format'

export const CHANNEL_SERIES = [
  { key: 'nabdi', color: 'bg-chart-1', label: { ar: 'نبضي', en: 'Nabdi' } },
  { key: 'online', color: 'bg-chart-2', label: { ar: 'أونلاين', en: 'Online' } },
  { key: 'walkin', color: 'bg-chart-3', label: { ar: 'حضوري', en: 'Walk-in' } },
]

const T = {
  closed: { ar: 'مقفل', en: 'Closed' },
  bookings: { ar: (n) => `${n} حجز`, en: (n) => `${n} bookings` },
}

const sumDay = (d) => CHANNEL_SERIES.reduce((s, c) => s + (d[c.key] ?? 0), 0)

/**
 * data: [{ key, label, today?, closed?, nabdi, online, walkin }] oldest → newest.
 * title, total (node; default «229 حجز»), note (Caption under the chart), footer (e.g. Outline sm Button).
 * shares: { nabdi: 58, online: 27, walkin: 15 } (default: computed from data).
 */
export function ChannelBarChart({ title, total, data = [], shares, note, footer, trackHeight = 255, className }) {
  const locale = useLocale()
  const sums = data.map((d) => (d.closed ? 0 : sumDay(d)))
  const grand = sums.reduce((a, b) => a + b, 0)
  const max = Math.max(1, ...sums)
  const share = (k) =>
    shares?.[k] ?? Math.round((data.reduce((s, d) => s + (d.closed ? 0 : d[k] ?? 0), 0) / (grand || 1)) * 100)
  const legend = CHANNEL_SERIES.map((c) => ({ ...c, pct: share(c.key) }))

  return (
    <Card data-slot="channel-bar-chart" className={cn('h-full gap-4 md:p-6', className)}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="type-title text-foreground">{title}</h3>
        <span className="type-label-sm tabular-nums text-muted-foreground">{total ?? T.bookings[locale](formatNumber(grand))}</span>
      </div>

      <ul className="flex flex-wrap items-center gap-x-4 gap-y-1" aria-label={title}>
        {legend.map((c) => (
          <li key={c.key} className="flex items-center gap-1.5 type-caption text-muted-foreground">
            <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-full', c.color)} />
            {c.label[locale]} <bdi dir="ltr">{c.pct}%</bdi>
          </li>
        ))}
      </ul>

      <ul className="flex items-end justify-between gap-2" role="list">
        {data.map((d, i) => {
          const dayTotal = sums[i]
          const segs = CHANNEL_SERIES.filter((c) => (d[c.key] ?? 0) > 0)
          const parts = CHANNEL_SERIES.map((c) => `${c.label[locale]} ${d[c.key] ?? 0}`).join(' · ')
          const aria = d.closed ? `${d.label}: ${T.closed[locale]}` : `${d.label}: ${T.bookings[locale](dayTotal)} (${parts})`
          const column = (
            <li
              key={d.key ?? i}
              tabIndex={d.closed ? undefined : 0}
              aria-label={aria}
              className="flex w-9 flex-col items-center gap-1.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <div className="flex w-full flex-col items-center justify-end gap-1" style={{ height: trackHeight }} aria-hidden="true">
                <span className={cn('type-caption tabular-nums', d.closed ? 'text-muted-foreground' : 'text-foreground')}>
                  {d.closed ? T.closed[locale] : dayTotal}
                </span>
                {!d.closed && (
                  <div className="flex w-7 flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${((trackHeight - 24) * dayTotal) / max}px` }}>
                    {segs.map((c) => (
                      <span key={c.key} className={cn('block w-full', c.color)} style={{ height: `${((d[c.key] ?? 0) / dayTotal) * 100}%` }} />
                    ))}
                  </div>
                )}
              </div>
              <span aria-hidden="true" className={cn('whitespace-nowrap type-caption', d.today ? 'text-primary' : 'text-muted-foreground')}>
                {d.label}
              </span>
            </li>
          )
          return d.closed ? (
            column
          ) : (
            <SimpleTooltip key={d.key ?? i} label={`${T.bookings[locale](dayTotal)} · ${parts}`}>
              {column}
            </SimpleTooltip>
          )
        })}
      </ul>

      {note && <p className="type-caption text-muted-foreground">{note}</p>}
      {footer && <div className="mt-auto flex items-center gap-2 pt-2">{footer}</div>}
    </Card>
  )
}
