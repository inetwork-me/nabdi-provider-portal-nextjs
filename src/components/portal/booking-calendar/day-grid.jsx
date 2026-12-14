'use client'

// Day grid (C2; Bookings › Calendar · Day 21:6651, tablet 21:7282): one column per doctor; head = name Label sm +
// «الباطنة · 5 حجوزات» Caption muted. 768: 3 doctor columns visible + sideways swipe, hint under the card.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { CAL_T } from './shared'
import { TimeGrid } from './time-grid'

/**
 * doctors: [{ id, name, specialty, count? }]. bookings: { [doctorId]: booking[] } (count defaults to the bookings only:
 *   breaks and awaiting requests are left out, so Day = Month = Check-ins; awaiting requests show as dashed blocks).
 * now ("10:40"), swipeHint (default built from the first hidden doctor), onSelect(booking, doctorId), label.
 * closed: the branch is closed that day (Friday) → every column is the muted «مغلق» panel, heads show «مغلق».
 */
export function DayGrid({ doctors = [], bookings = {}, now, swipeHint, narrowVisible = 3, closed = false, onSelect, label, className }) {
  const locale = useLocale()
  const columns = doctors.map((d) => {
    const n = d.count ?? (bookings[d.id] ?? []).filter((b) => b.status !== 'break' && b.status !== 'awaiting').length
    return {
      key: d.id,
      closed,
      head: (
        <>
          <span className="truncate type-label-sm text-foreground">{d.name}</span>
          <span className="truncate type-caption text-muted-foreground">
            {closed ? CAL_T.closed[locale] : [d.specialty, CAL_T.bookingsHead[locale](n)].filter(Boolean).join(' · ')}
          </span>
        </>
      ),
    }
  })
  const hidden = doctors.slice(narrowVisible).map((d) => d.name).join('، ')
  const hint =
    swipeHint ??
    (locale === 'ar'
      ? `اسحب يمين ويسار عشان تشوف باقي الأطباء (${hidden})`
      : `Swipe sideways to see more doctors (${hidden})`)
  return (
    <TimeGrid
      className={className}
      columns={columns}
      bookings={bookings}
      now={now}
      narrowVisible={narrowVisible}
      swipeHint={hint}
      onSelect={onSelect}
      label={label}
    />
  )
}
