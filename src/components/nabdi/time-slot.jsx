'use client'

import { forwardRef } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'

const T = { ar: { booked: 'محجوز', past: 'فات وقته' }, en: { booked: 'booked', past: 'past' } }

/**
 * Time Slot (Figma 39:282). States × Dir: Available 39:270/39:272 · Selected 39:274/39:276 · Booked 39:278/39:280 ·
 * Hover 52:447/52:451 · Focus 52:449/52:453.
 * 100×40 rounded-md, Label sm centred (Latin digits; Arabic ص/م). Available = card + input border + shadow-xs;
 * Hover = accent fill; Focus = border-ring + Focus/Ring; Selected = primary, no border; Booked = muted, no border,
 * line-through, aria-disabled and announced "booked" (still focusable so arrow keys pass it).
 * strike=false: booked slots are only muted (the Bookings frames 29:9824 / 31:10635 draw no line-through).
 * past: the time has gone today — same muted look, announced «فات وقته» / "past" instead of booked.
 * A radio inside a radiogroup (see Time-slot Picker): role="radio" + aria-checked. Below md the hit area is 44.
 * data-demo="hover" | "focus" forces the look for the DS showcase.
 */
export const TimeSlot = forwardRef(function TimeSlot(
  { label, selected = false, booked = false, past = false, strike = true, onSelect, className, onClick, ...props },
  ref,
) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  return (
    <button
      ref={ref}
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={booked || undefined}
      data-slot="time-slot"
      data-state={booked ? 'booked' : selected ? 'selected' : 'available'}
      onClick={(e) => {
        onClick?.(e)
        if (!booked) onSelect?.()
      }}
      className={cn(
        'inline-flex h-10 w-[100px] shrink-0 items-center justify-center rounded-md border type-label-sm tabular-nums outline-none max-lg:h-11',
        'transition-[color,background-color,border-color,box-shadow]',
        'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
        'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
        !selected && !booked && 'border-input bg-card text-foreground shadow-xs hover:bg-accent data-[demo=hover]:bg-accent',
        selected && !booked && 'border-transparent bg-primary text-primary-foreground',
        booked && 'cursor-not-allowed border-transparent bg-muted text-muted-foreground',
        booked && strike && !past && 'line-through',
        className,
      )}
      {...props}
    >
      <bdi>{label}</bdi>
      {booked && <span className="sr-only"> ({past ? t.past : t.booked})</span>}
    </button>
  )
})

/** "16:30" → "4:30 PM" / «4:30 م» (Latin digits; ص/م in Arabic). */
export function formatSlotTime(hhmm, locale = 'ar') {
  const [h, m] = String(hhmm).split(':').map(Number)
  const h12 = ((h + 11) % 12) + 1
  const pm = h >= 12
  const suffix = locale === 'ar' ? (pm ? 'م' : 'ص') : pm ? 'PM' : 'AM'
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`
}
