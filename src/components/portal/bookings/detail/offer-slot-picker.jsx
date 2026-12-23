'use client'

// «اختر لين 3 أوقات» (A 114:28532 / EN 120:30470): the DS Time-slot Picker look (39:508) with a multi pick. The shared
// <TimeSlotPicker> holds one time, so this composes the same DS parts (Day Chip, Time Slot, Icon Buttons, Separator)
// in the same layout: header (doctor · Hijri month of the week · prev / next week), the week strip, Morning / Evening
// groups, footer summary «اخترت 3 من 3 · تقدر تختار من أكثر من يوم». Slots are checkboxes (role=checkbox): up to `max`
// across days; a time before `earliest` (now + 2 h), a booked one and a just-taken one (`taken`, the 409 slotTaken
// variant 115:29024) show the Booked state. Below md the strip and the slot rows scroll as the DS picker does.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { DayChip } from '@/components/nabdi/day-chip'
import { TimeSlot, formatSlotTime } from '@/components/nabdi/time-slot'
import { addDays, hijriMonthName, parseISO, toHijri } from '@/lib/dates'
import { atRiyadh } from '@/lib/domain/bookings'

const T = {
  ar: { prev: 'الأسبوع اللي قبل', next: 'الأسبوع الجاي', days: 'الأيام', morning: 'الصباح', evening: 'المساء', ah: 'هـ', weekdays: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'], long: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] },
  en: { prev: 'Previous week', next: 'Next week', days: 'Days', morning: 'Morning', evening: 'Evening', ah: ' AH', weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], long: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] },
}
const dow = (iso) => parseISO(iso).getUTCDay()

function hijriRange(days, locale, t) {
  const a = toHijri(days[0])
  const b = toHijri(days[days.length - 1])
  const ma = hijriMonthName(a.month, locale)
  const mb = hijriMonthName(b.month, locale)
  if (a.month === b.month) return `${ma} ${b.year}${t.ah}`
  return a.year === b.year ? `${ma} – ${mb} ${b.year}${t.ah}` : `${ma} ${a.year} – ${mb} ${b.year}${t.ah}`
}

/** Arrow keys move focus inside a group of [role=radio|checkbox] buttons (mirrored in RTL). */
function useRoving(rtl, role) {
  return (e) => {
    const items = [...e.currentTarget.querySelectorAll(`[role="${role}"]`)]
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

/**
 * slots: { [date]: { closed, morning: [{ time, booked }], evening: [...] } } (rescheduleSlots) · start: first day shown
 * (Sunday) · date / onDateChange · picks: [ISO startsAt] · onToggle(iso) · earliest: ISO · taken: Set of ISO · max.
 */
export function OfferSlotPicker({ title, slots, start, date, onDateChange, picks, onToggle, earliest, taken, max = 3, summary, className, ...props }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const rtl = locale === 'ar'
  const uid = React.useId()
  const [from, setFrom] = React.useState(start)
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i))
  const dayKeys = useRoving(rtl, 'radio')
  const slotKeys = useRoving(rtl, 'checkbox')
  const earliestMs = Date.parse(earliest)

  const state = (d, s) => {
    const iso = atRiyadh(d, s.time)
    const off = s.booked || Date.parse(iso) < earliestMs || taken?.has(iso)
    return { iso, off }
  }
  const freeOn = (d) => {
    const s = slots?.[d]
    return Boolean(s && !s.closed && [...s.morning, ...s.evening].some((x) => !state(d, x).off))
  }
  const day = date ? slots?.[date] : null
  const groups = [
    { key: 'am', icon: 'sun-1', label: t.morning, list: day?.morning ?? [] },
    { key: 'pm', icon: 'moon', label: t.evening, list: day?.evening ?? [] },
  ].filter((g) => g.list.length)
  const full = picks.length >= max
  const dayStop = days.includes(date) ? date : days.find((d) => freeOn(d))

  return (
    <div data-slot="time-slot-picker" className={cn('flex w-full flex-col gap-4 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm max-md:p-4', className)} {...props}>
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5" aria-live="polite">
          <span className="type-title text-foreground">{title}</span>
          <span className="type-body-sm text-muted-foreground">{hijriRange(days, locale, t)}</span>
        </div>
        <Button type="button" variant="outline" size="icon-sm" className="max-md:size-11" aria-label={t.prev} disabled={from <= start} onClick={() => setFrom((f) => (addDays(f, -7) < start ? start : addDays(f, -7)))}>
          <Icon name="arrow-left-2" />
        </Button>
        <Button type="button" variant="outline" size="icon-sm" className="max-md:size-11" aria-label={t.next} disabled={!slots?.[addDays(from, 7)]} onClick={() => setFrom((f) => addDays(f, 7))}>
          <Icon name="arrow-right-2" />
        </Button>
      </div>

      <div role="radiogroup" aria-label={t.days} onKeyDown={dayKeys} className="-m-1 flex justify-between gap-2 overflow-x-auto p-1 max-md:justify-start">
        {days.map((d) => {
          const hd = toHijri(d)
          const n = picks.filter((iso) => iso.startsWith(d)).length
          return (
            <DayChip
              key={d}
              weekday={t.weekdays[dow(d)]}
              day={hd.day}
              altDay={parseISO(d).getUTCDate()}
              selected={d === date}
              disabled={!freeOn(d) && !n}
              tabIndex={d === dayStop ? 0 : -1}
              aria-label={`${t.long[dow(d)]} ${hd.day} ${hijriMonthName(hd.month, locale)}`}
              onSelect={() => onDateChange?.(d)}
            />
          )
        })}
      </div>

      {groups.map((g) => {
        const tabStop = g.list.find((s) => picks.includes(state(date, s).iso))?.time ?? (g.list.find((s) => !state(date, s).off) ?? g.list[0])?.time
        return (
          <div key={g.key} className="flex flex-col gap-2">
            <div id={`${uid}-${g.key}`} className="flex items-center gap-1.5 type-label-sm text-muted-foreground">
              <Icon name={g.icon} size={16} />
              <span>{g.label}</span>
            </div>
            <div role="group" aria-labelledby={`${uid}-${g.key}`} onKeyDown={slotKeys} className="flex flex-wrap gap-2 max-md:grid max-md:grid-cols-3">
              {g.list.map((s) => {
                const { iso, off } = state(date, s)
                const on = picks.includes(iso)
                const blocked = off && !on
                return (
                  <TimeSlot
                    key={s.time}
                    role="checkbox"
                    aria-checked={on}
                    aria-disabled={blocked || (!on && full) || undefined}
                    label={formatSlotTime(s.time, locale)}
                    booked={blocked}
                    strike={false}
                    selected={on}
                    data-iso={iso}
                    tabIndex={tabStop === s.time ? 0 : -1}
                    onSelect={() => (on || !full ? onToggle(iso) : null)}
                    className="max-md:w-full"
                  />
                )
              })}
            </div>
          </div>
        )
      })}

      <Separator />
      <p className="type-label-sm text-foreground" aria-live="polite">
        {summary}
      </p>
    </div>
  )
}
