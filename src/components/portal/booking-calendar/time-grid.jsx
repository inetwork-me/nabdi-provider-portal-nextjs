'use client'

// Time grid shared by the day and week views (C2). Card rounded-xl border bg-card; head row 64; time column 56 at the
// logical start with hour labels (Caption muted, top-aligned); body 11 × 56 px rows (8 ص → 7 م), 1 px hour lines and
// column separators in `border`. Now line: 2 px bg-destructive across the data columns (not the time column).
// Narrow container (< 48rem, the 768 frame) with `narrowVisible`: columns get a min width so that many fit,
// the rest scroll sideways (swipe), and `swipeHint` shows under the card.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { BODY_PX, HOURS, HOUR_PX, CAL_T, formatClock, yOf, toMinutes, DAY_START, DAY_END, layoutLanes } from './shared'
import { BookingBlock } from './booking-block'

// Static class names (Tailwind must see them): N columns visible in a narrow container.
const NARROW = {
  2: '@max-3xl/cal:[--col-min:calc((100cqw_-_58px)/2)]',
  3: '@max-3xl/cal:[--col-min:calc((100cqw_-_58px)/3)]',
  4: '@max-3xl/cal:[--col-min:calc((100cqw_-_58px)/4)]',
}

/**
 * columns: [{ key, head (node), today?, closed?, closedLabel? }]. bookings: { [columnKey]: booking[] }.
 * now ("10:40" | minutes | null); nowColumn: draw the now line in that column only (week view). compactBlocks (week). narrowVisible (e.g. 3). swipeHint (node). onSelect(booking, columnKey).
 */
export function TimeGrid({ columns = [], bookings = {}, now, nowColumn, compactBlocks = false, narrowVisible, swipeHint, onSelect, label, className }) {
  const locale = useLocale()
  const nowMin = now == null ? null : toMinutes(now)
  const showNow = nowMin != null && nowMin >= DAY_START * 60 && nowMin <= DAY_END * 60
  const colMin = NARROW[narrowVisible] ?? ''

  return (
    <div data-slot="time-grid" className={cn('@container/cal flex flex-col gap-3', className)}>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="overflow-x-auto overscroll-x-contain" role="region" aria-label={label} tabIndex={narrowVisible ? 0 : undefined}>
          <div
            className={cn('grid [--col-min:0px]', colMin)}
            style={{ gridTemplateColumns: `56px repeat(${columns.length}, minmax(var(--col-min), 1fr))` }}
          >
            {/* head */}
            <div className="h-16 border-b border-border" />
            {columns.map((c) => (
              <div
                key={c.key}
                aria-current={c.today ? 'date' : undefined}
                className={cn('flex h-16 flex-col items-center justify-center border-s border-b border-border px-2 text-center', c.today && 'bg-primary-soft')}
              >
                {c.head}
              </div>
            ))}

            {/* time column */}
            <div className="relative" style={{ height: BODY_PX }} aria-hidden="true">
              {HOURS.map((h, i) => (
                <span key={h} className="absolute inset-x-0 px-1 pt-1.5 text-center type-caption whitespace-nowrap text-muted-foreground" style={{ top: i * HOUR_PX }}>
                  {formatClock(`${h}:00`, locale)}
                </span>
              ))}
            </div>

            {/* data columns */}
            {columns.map((c, ci) => (
              <div key={c.key} className="relative border-s border-border" style={{ height: BODY_PX }}>
                {HOURS.slice(1).map((h, i) => (
                  <span key={h} aria-hidden="true" className="absolute inset-x-0 border-t border-border" style={{ top: (i + 1) * HOUR_PX }} />
                ))}
                {c.closed ? (
                  <div className="absolute inset-1 rounded-md bg-muted p-2 text-start type-caption text-muted-foreground">
                    {c.closedLabel ?? CAL_T.closed[locale]}
                  </div>
                ) : (
                  layoutLanes(bookings[c.key] ?? []).map((b) => (
                    <BookingBlock key={b.id} booking={b} compact={compactBlocks} onSelect={onSelect ? (bk) => onSelect(bk, c.key) : undefined} />
                  ))
                )}
                {showNow && (nowColumn == null || nowColumn === c.key) && (
                  <span
                    role={ci === 0 || nowColumn != null ? 'img' : undefined}
                    aria-label={ci === 0 || nowColumn != null ? `${CAL_T.now[locale]} ${formatClock(nowMin, locale)}` : undefined}
                    aria-hidden={ci === 0 || nowColumn != null ? undefined : true}
                    className="pointer-events-none absolute inset-x-0 z-10 h-0.5 -translate-y-1/2 bg-destructive"
                    style={{ top: yOf(nowMin) }}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {swipeHint && narrowVisible && columns.length > narrowVisible && (
        <p className="hidden type-caption text-muted-foreground @max-3xl/cal:block">{swipeHint}</p>
      )}
    </div>
  )
}
