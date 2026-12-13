'use client'

// Booking block (C2): absolute in its column, inset 4 px at the sides and 2 px top/bottom (a 30-min booking is 24 high,
// 45 → 38, 60 → 52, as drawn). rounded-md px-2 py-1; patient name Label xs truncated; second line Caption
// «تقويم · 10:00 ص» (service · time) when the block is ≥ 38 high and not compact (week view = name only).
// Tone by status (BOOKING_STATUS); awaiting reply = dashed amber border. Break is not clickable.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { BOOKING_STATUS, HOUR_PX, formatClock, toMinutes, yOf } from './shared'

/** booking: { id, start: "09:00", end?: "09:30", minutes?: 30, name, service?, status }. onSelect(booking). */
export function BookingBlock({ booking, compact = false, onSelect, className }) {
  const locale = useLocale()
  const status = BOOKING_STATUS[booking.status] ?? BOOKING_STATUS.confirmed
  const dur = booking.minutes ?? toMinutes(booking.end) - toMinutes(booking.start)
  const top = yOf(booking.start) + 2
  const height = Math.max(20, (dur * HOUR_PX) / 60 - 4)
  const isBreak = booking.status === 'break'
  const name = isBreak ? (booking.name ?? status.label[locale]) : booking.name
  const time = formatClock(booking.start, locale)
  const second = !compact && height >= 38 && (booking.service ? `${booking.service} · ${time}` : null)
  const aria = [name, booking.service, time, !isBreak && status.label[locale]].filter(Boolean).join(' · ')
  const Comp = isBreak || !onSelect ? 'div' : 'button'

  return (
    <Comp
      data-slot="booking-block"
      data-status={booking.status}
      type={Comp === 'button' ? 'button' : undefined}
      onClick={Comp === 'button' ? () => onSelect(booking) : undefined}
      aria-label={Comp === 'button' ? aria : undefined}
      title={aria}
      className={cn(
        'absolute inset-x-1 flex flex-col overflow-hidden rounded-md px-2 py-1 text-start',
        Comp === 'button' && 'cursor-pointer outline-none transition-[filter] hover:brightness-[0.97] focus-visible:z-20 focus-visible:ring-[3px] focus-visible:ring-ring/50',
        status.block,
        className,
      )}
      style={{ top, height }}
    >
      <span className="truncate type-label-xs">{name}</span>
      {second && (
        <span className="truncate type-caption opacity-80">
          <bdi>{second}</bdi>
        </span>
      )}
    </Comp>
  )
}
