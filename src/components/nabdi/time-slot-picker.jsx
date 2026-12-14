'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { DayChip } from '@/components/nabdi/day-chip'
import { TimeSlot, formatSlotTime } from '@/components/nabdi/time-slot'
import { addDays, hijriMonthName, parseISO, toHijri } from '@/lib/dates'

const T = {
  ar: {
    title: 'اختر الوقت',
    prev: 'الأسبوع اللي قبل',
    next: 'الأسبوع الجاي',
    days: 'الأيام',
    morning: 'الصباح',
    evening: 'المساء',
    night: 'الليل',
    cont: 'كمّل',
    more: 'تواريخ ثانية',
    ah: 'هـ',
    weekdays: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    weekdaysLong: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
  },
  en: {
    title: 'Choose a time',
    prev: 'Previous week',
    next: 'Next week',
    days: 'Days',
    morning: 'Morning',
    evening: 'Evening',
    night: 'Night',
    cont: 'Continue',
    more: 'More dates',
    ah: ' AH',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    weekdaysLong: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  },
}

const dow = (iso) => parseISO(iso).getUTCDay()

/** Hijri month range of the visible week: «جمادى الآخرة – رجب 1448هـ» / "Jumada II – Rajab 1448 AH". */
function hijriRange(days, locale, t) {
  const a = toHijri(days[0])
  const b = toHijri(days[days.length - 1])
  const ma = hijriMonthName(a.month, locale)
  const mb = hijriMonthName(b.month, locale)
  if (a.month === b.month) return `${ma} ${b.year}${t.ah}`
  return a.year === b.year ? `${ma} – ${mb} ${b.year}${t.ah}` : `${ma} ${a.year} – ${mb} ${b.year}${t.ah}`
}

/**
 * Roving focus for a radiogroup of buttons (role="radio"): Left/Right mirrored in RTL, Up/Down = previous/next,
 * Home/End. Enter/Space are native button clicks. Returns onKeyDown for the group container.
 */
function useRoving(rtl) {
  return (e) => {
    const items = [...e.currentTarget.querySelectorAll('[role="radio"]')]
    const i = items.indexOf(document.activeElement)
    if (i < 0) return
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    let n = null
    if (e.key === fwd || e.key === 'ArrowDown') n = Math.min(items.length - 1, i + 1)
    else if (e.key === back || e.key === 'ArrowUp') n = Math.max(0, i - 1)
    else if (e.key === 'Home') n = 0
    else if (e.key === 'End') n = items.length - 1
    if (n == null) return
    e.preventDefault()
    items[n].focus()
  }
}

function SlotGroup({ id, icon, label, slots, value, onChange, locale, rtl, strikeBooked, slotColumns }) {
  const onKeyDown = useRoving(rtl)
  // One tab stop per group: the selected slot, else the first free one.
  const tabStop = slots.some((s) => s.time === value) ? value : (slots.find((s) => !s.booked) ?? slots[0])?.time
  return (
    <div className="flex flex-col gap-2">
      <div id={id} className="flex items-center gap-1.5 type-label-sm text-muted-foreground">
        <Icon name={icon} size={16} />
        <span>{label}</span>
      </div>
      <div role="radiogroup" aria-labelledby={id} onKeyDown={onKeyDown} className={cn('flex flex-wrap gap-2 max-md:grid max-md:grid-cols-3', slotColumns === 4 && 'md:grid md:grid-cols-4')}>
        {slots.map((s) => (
          <TimeSlot
            key={s.time}
            label={formatSlotTime(s.time, locale)}
            booked={s.booked}
            past={Boolean(s.past)}
            strike={strikeBooked}
            selected={value === s.time}
            onSelect={() => onChange?.(s.time)}
            tabIndex={tabStop === s.time ? 0 : -1}
            className={cn('max-md:w-full', slotColumns && 'md:w-full')}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * Time-slot Picker (Figma 39:508 · LTR 39:308 / RTL 39:410, 480 wide). Booking step "Date & time".
 * Header: title + Hijri month range of the week, Previous / Next week Icon Buttons (Outline sm, arrows mirror in RTL).
 * Days: 7 Day Chips from `start` (Hijri main, Gregorian small), a radiogroup with roving focus; disabled = closed or full.
 * Slots: Morning (sun-1) / Evening (moon) groups of Time Slots from the doctor's schedule (`getSlots(iso)`).
 * Footer: summary (weekday + Hijri date · time) + Continue (primary, logical end). Mobile: full width, strip scrolls,
 * footer sticks to the bottom of the scroll container. Weeks move by 7 days; Previous stops at `minDate`.
 *
 * Props: start (ISO first day shown), minDate (ISO, optional), date / onDateChange (ISO), time / onTimeChange ("16:30"),
 * showContinue=false hides Continue when a dialog footer owns the action (Reschedule 31:10635).
 * getSlots(iso) → { morning: [{ time, booked }], evening: [...] }, isDayDisabled(iso), onContinue({ date, time }),
 * strikeBooked (default true; false = booked slots only muted, as the Bookings frames draw), slotColumns (4 = a fixed
 *   4-column slot grid from md, Reschedule 31:10635). Slots may carry `past` (announced as past, not booked).
 * onMoreDates (optional: shows a "More dates" link that opens the shared Date Picker — not drawn in Figma), title.
 */
export function TimeSlotPicker({
  start,
  minDate,
  date,
  onDateChange,
  time,
  onTimeChange,
  getSlots,
  isDayDisabled,
  onContinue,
  showContinue = true,
  onMoreDates,
  title,
  strikeBooked = true,
  slotColumns,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const rtl = locale === 'ar'
  const uid = useId()
  const [from, setFrom] = useState(start)
  const min = minDate
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))
  const dayKeys = useRoving(rtl)
  const stripRef = useRef(null)

  // Keep the selected day in view on the scrolling mobile strip.
  useEffect(() => {
    stripRef.current?.querySelector('[aria-checked="true"]')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [from])

  const slots = (date && getSlots?.(date)) || { morning: [], evening: [] }
  // Night group (Wave 3 review): slots from 10 PM and after midnight (special hours such as Ramadan 8 PM–2 AM) read
  // «الليل» / "Night", not «المساء». `slots.night` may also be passed explicitly.
  const isNight = (x) => x.time >= '22:00' || x.time < '05:00'
  const evening = slots.night ? (slots.evening ?? []) : (slots.evening ?? []).filter((x) => !isNight(x))
  const night = slots.night ?? (slots.evening ?? []).filter(isNight)
  const dayStop = days.includes(date) ? date : days.find((d) => !isDayDisabled?.(d))

  const h = date ? toHijri(date) : null
  const summary =
    date && time ? `${t.weekdaysLong[dow(date)]} ${h.day} ${hijriMonthName(h.month, locale)} · ${formatSlotTime(time, locale)}` : ''

  return (
    <div
      data-slot="time-slot-picker"
      className={cn('flex w-full max-w-[480px] flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm', className)}
      {...props}
    >
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" aria-live="polite">
          <span className="type-title text-foreground">{title ?? t.title}</span>
          <span className="type-body-sm text-muted-foreground">{hijriRange(days, locale, t)}</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          aria-label={t.prev}
          disabled={!!min && from <= min}
          onClick={() => setFrom((f) => (min && addDays(f, -7) < min ? min : addDays(f, -7)))}
        >
          <Icon name="arrow-left-2" />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" aria-label={t.next} onClick={() => setFrom((f) => addDays(f, 7))}>
          <Icon name="arrow-right-2" />
        </Button>
      </div>

      <div
        ref={stripRef}
        role="radiogroup"
        aria-label={t.days}
        onKeyDown={dayKeys}
        className="-m-1 flex justify-between gap-2 overflow-x-auto p-1 max-md:justify-start"
      >
        {days.map((d) => {
          const hd = toHijri(d)
          return (
            <DayChip
              key={d}
              weekday={t.weekdays[dow(d)]}
              day={hd.day}
              altDay={parseISO(d).getUTCDate()}
              selected={d === date}
              disabled={!!isDayDisabled?.(d)}
              tabIndex={d === dayStop ? 0 : -1}
              aria-label={`${t.weekdaysLong[dow(d)]} ${hd.day} ${hijriMonthName(hd.month, locale)}`}
              onSelect={() => onDateChange?.(d)}
            />
          )
        })}
      </div>

      {onMoreDates && (
        <Button type="button" variant="link" size="sm" className="self-start" onClick={onMoreDates}>
          <Icon name="calendar-1" />
          {t.more}
        </Button>
      )}

      {slots.morning?.length > 0 && (
        <SlotGroup id={`${uid}-am`} icon="sun-1" label={t.morning} slots={slots.morning} value={time} onChange={onTimeChange} locale={locale} rtl={rtl} strikeBooked={strikeBooked} slotColumns={slotColumns} />
      )}
      {evening.length > 0 && (
        <SlotGroup id={`${uid}-pm`} icon="moon" label={t.evening} slots={evening} value={time} onChange={onTimeChange} locale={locale} rtl={rtl} strikeBooked={strikeBooked} slotColumns={slotColumns} />
      )}
      {night.length > 0 && (
        <SlotGroup id={`${uid}-night`} icon="moon" label={t.night} slots={night} value={time} onChange={onTimeChange} locale={locale} rtl={rtl} strikeBooked={strikeBooked} slotColumns={slotColumns} />
      )}

      <Separator />
      <div className="flex items-center gap-3 bg-card max-md:sticky max-md:bottom-0 max-md:py-2">
        <span className="min-w-0 flex-1 type-label-sm text-foreground" aria-live="polite">
          {summary}
        </span>
        {showContinue && (
          <Button type="button" disabled={!date || !time} onClick={() => onContinue?.({ date, time })}>
            {t.cont}
          </Button>
        )}
      </div>
    </div>
  )
}
