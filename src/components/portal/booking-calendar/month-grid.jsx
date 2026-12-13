'use client'

// Hijri month grid (C2; Bookings › Calendar · Month 22:7741, EN 35:16165). Card; weekday header row 40 (Caption muted,
// centred, Sun → Sat); cells ~116 high with 1 px borders: Hijri day (Label semibold) at the start, Gregorian day
// (Caption muted) at the end; «18 حجز» Caption text-primary; optional «2 بانتظار ردك» warning-soft pill; load bar at
// the bottom (h-1 bg-muted, primary fill from the logical start, amber when count ≥ nearFullAt — 16 in the log).
// Today: Hijri number in a 28 primary circle. Fridays: bg-muted + «مغلق». Days outside the month: bg-muted, numbers only.
// A cell is a button → onSelectDay(iso) (opens the Day view). Footnote under the card.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatHijri, monthGrid, parseISO, weekdayName } from '@/lib/dates'
import { LoadTrack } from '../load-bar'
import { CAL_T } from './shared'

const T = {
  footnote: {
    ar: 'الشريط تحت الرقم يوضّح زحمة اليوم · البرتقالي يعني قرّب يمتلي',
    en: "The bar shows how busy the day is · amber means it's nearly full",
  },
}

/**
 * year, month (Hijri), today (ISO), days: { [iso]: { count, awaiting? } }, capacity (bar = count / capacity, default 28),
 * nearFullAt (default 16), closedWeekdays ([5]), onSelectDay(iso), footnote (node | false).
 */
export function MonthGrid({ year, month, today, days = {}, capacity = 28, nearFullAt = 16, closedWeekdays = [5], onSelectDay, footnote, className }) {
  const locale = useLocale()
  const { weeks } = monthGrid('hijri', year, month)
  const headDays = weeks[0].map((c) => weekdayName(c.iso, locale, 'long'))

  return (
    <div data-slot="month-grid" className={cn('flex flex-col gap-3', className)}>
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div role="grid" aria-label={formatHijri(weeks[1][0].iso, locale, { year: true }).replace(/^\d+\s/, '')}>
          <div role="row" className="grid h-10 grid-cols-7 border-b border-border">
            {headDays.map((d) => (
              <div key={d} role="columnheader" className="flex items-center justify-center type-caption text-muted-foreground">
                {d}
              </div>
            ))}
          </div>
          {weeks.map((w, wi) => (
            <div key={wi} role="row" className="grid grid-cols-7 border-b border-border last:border-b-0">
              {w.map((c) => {
                const closed = closedWeekdays.includes(parseISO(c.iso).getUTCDay())
                const info = !c.outside && !closed ? days[c.iso] : null
                const isToday = c.iso === today
                const muted = c.outside || closed
                const aria = [
                  formatHijri(c.iso, locale, { weekday: true }),
                  closed && !c.outside ? CAL_T.closed[locale] : null,
                  info?.count != null ? CAL_T.bookingsCell[locale](info.count) : null,
                  info?.awaiting ? CAL_T.awaiting[locale](info.awaiting) : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
                const Comp = onSelectDay && !muted ? 'button' : 'div'
                return (
                  <div key={c.iso} role="gridcell" aria-current={isToday ? 'date' : undefined} className="border-s border-border first:border-s-0">
                    <Comp
                      type={Comp === 'button' ? 'button' : undefined}
                      onClick={Comp === 'button' ? () => onSelectDay(c.iso) : undefined}
                      aria-label={aria}
                      className={cn(
                        'flex h-[116px] w-full flex-col gap-1 p-2 text-start outline-none',
                        muted ? 'bg-muted' : 'bg-card',
                        Comp === 'button' && 'cursor-pointer transition-colors hover:bg-accent/40 focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50',
                      )}
                    >
                      <span className="flex items-start justify-between gap-1" aria-hidden="true">
                        <span
                          className={cn(
                            'font-semibold tabular-nums',
                            isToday
                              ? 'flex size-7 items-center justify-center rounded-full bg-primary type-label-sm text-primary-foreground'
                              : 'type-label text-foreground',
                          )}
                        >
                          {c.day}
                        </span>
                        <span className="type-caption tabular-nums text-muted-foreground">{c.altDay}</span>
                      </span>
                      {closed && !c.outside && <span className="type-caption text-muted-foreground" aria-hidden="true">{CAL_T.closed[locale]}</span>}
                      {info?.count != null && (
                        <span className="type-caption text-primary" aria-hidden="true">
                          {CAL_T.bookingsCell[locale](info.count)}
                        </span>
                      )}
                      {info?.awaiting > 0 && (
                        <span aria-hidden="true" className="w-fit rounded-full bg-warning-soft px-2.5 py-0.5 type-caption text-warning-soft-foreground">
                          {CAL_T.awaiting[locale](info.awaiting)}
                        </span>
                      )}
                      {info?.count != null && (
                        <LoadTrack value={info.count / capacity} amber={info.count >= nearFullAt} className="mt-auto h-1" aria-hidden="true" />
                      )}
                    </Comp>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
      {footnote !== false && <p className="type-caption text-muted-foreground">{footnote ?? T.footnote[locale]}</p>}
    </div>
  )
}
