'use client'

// Week grid (C2; Bookings › Calendar · Week 21:7769): 7 day columns Sun → Sat (RTL: Sunday on the right).
// Head «الأحد 4» Label sm (weekday + Hijri day) + «4 حجوزات» Caption; today's head tinted primary-soft;
// Friday (closedWeekdays) = muted panel «مغلق». Blocks show the name only.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { addDays, parseISO, toHijri, weekdayName } from '@/lib/dates'
import { CAL_T } from './shared'
import { TimeGrid } from './time-grid'

/** weekStart (ISO Sunday), today (ISO), bookings: { [iso]: booking[] }, closedWeekdays ([5]), now, onSelect(booking, iso). */
export function WeekGrid({ weekStart, today, bookings = {}, closedWeekdays = [5], now, onSelect, label, className }) {
  const locale = useLocale()
  const columns = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(weekStart, i)
    const closed = closedWeekdays.includes(parseISO(iso).getUTCDay())
    const n = (bookings[iso] ?? []).filter((b) => b.status !== 'break').length
    return {
      key: iso,
      today: iso === today,
      closed,
      head: (
        <>
          <span className={cn('type-label-sm', iso === today ? 'text-primary' : 'text-foreground')}>
            {weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short')} {toHijri(iso).day}
          </span>
          <span className="type-caption text-muted-foreground">{closed ? CAL_T.closed[locale] : CAL_T.bookingsHead[locale](n)}</span>
        </>
      ),
    }
  })
  return (
    <TimeGrid
      className={className}
      columns={columns}
      bookings={bookings}
      now={today && columns.some((c) => c.today) ? now : null}
      nowColumn={today}
      compactBlocks
      onSelect={onSelect}
      label={label}
    />
  )
}
