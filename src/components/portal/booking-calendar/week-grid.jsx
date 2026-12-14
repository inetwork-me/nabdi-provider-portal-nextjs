'use client'

// Week grid (C2; Bookings › Calendar · Week 21:7769): 7 day columns Sun → Sat (RTL: Sunday on the right).
// Head «الأحد 4» Label sm (weekday + Hijri day) + «4 حجوزات» Caption; today's head tinted primary-soft;
// Friday (closedWeekdays) = muted panel «مغلق». Blocks show the name only. Counts = bookings only (no breaks, no
// awaiting requests). Narrow container (768 frame 21:8389 / EN 35:15467): «أحد» / «4 رجب» ("Sun" / "4 Rajab").
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { addDays, hijriMonthName, parseISO, toHijri, weekdayName } from '@/lib/dates'
import { AR_WEEKDAY_SHORT, CAL_T } from './shared'
import { TimeGrid } from './time-grid'

/** weekStart (ISO Sunday), today (ISO), bookings: { [iso]: booking[] }, closedWeekdays ([5]), now, onSelect(booking, iso). */
export function WeekGrid({ weekStart, today, bookings = {}, closedWeekdays = [5], now, onSelect, label, className }) {
  const locale = useLocale()
  const columns = Array.from({ length: 7 }, (_, i) => {
    const iso = addDays(weekStart, i)
    const closed = closedWeekdays.includes(parseISO(iso).getUTCDay())
    const n = (bookings[iso] ?? []).filter((b) => b.status !== 'break' && b.status !== 'awaiting').length
    const h = toHijri(iso)
    const tone = iso === today ? 'text-primary' : 'text-foreground'
    const shortDay = locale === 'ar' ? AR_WEEKDAY_SHORT[parseISO(iso).getUTCDay()] : weekdayName(iso, locale, 'short')
    return {
      key: iso,
      today: iso === today,
      closed,
      head: (
        <>
          <span className={cn('type-label-sm @max-3xl/cal:hidden', tone)}>
            {weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short')} {h.day}
          </span>
          <span className="type-caption text-muted-foreground @max-3xl/cal:hidden">{closed ? CAL_T.closed[locale] : CAL_T.bookingsHead[locale](n)}</span>
          <span className={cn('hidden type-label-sm @max-3xl/cal:inline', tone)}>{shortDay}</span>
          <span className="hidden type-caption text-muted-foreground @max-3xl/cal:inline">
            {closed ? CAL_T.closed[locale] : `${h.day} ${hijriMonthName(h.month, locale)}`}
          </span>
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
