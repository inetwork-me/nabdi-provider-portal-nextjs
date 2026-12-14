'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import {
  addDays,
  formatReadout,
  fromHijri,
  gregorianMonthName,
  hijriMonthName,
  monthGrid,
  parseISO,
  toHijri,
  toISO,
} from '@/lib/dates'

const T = {
  ar: {
    prev: 'الشهر اللي قبل',
    next: 'الشهر الجاي',
    weekdays: ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'],
    ah: 'هـ',
  },
  en: {
    prev: 'Previous month',
    next: 'Next month',
    weekdays: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'],
    ah: ' AH',
  },
}

/** Today as ISO in the user's local time zone. */
export function todayISO() {
  const d = new Date()
  return toISO(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12)))
}

/** { year, month } of an ISO date in the given calendar. */
function monthOf(calendar, iso) {
  if (calendar === 'hijri') {
    const h = toHijri(iso)
    return { year: h.year, month: h.month }
  }
  const d = parseISO(iso)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 }
}
function firstOf(calendar, year, month) {
  if (month < 1) return firstOf(calendar, year - 1, 12)
  if (month > 12) return firstOf(calendar, year + 1, 1)
  return calendar === 'hijri' ? fromHijri(year, month, 1) : toISO(new Date(Date.UTC(year, month - 1, 1, 12)))
}

/** "Jumada II 1448 AH" / «جمادى الآخرة 1448هـ» · "December 2026" / «ديسمبر 2026». */
function monthTitle(calendar, { year, month }, locale) {
  const t = T[locale] ?? T.en
  // Gregorian inside Arabic keeps Latin months (lead decision): «Dec 2026», isolated LTR.
  if (calendar !== 'hijri') return locale === 'ar' ? `\u2066${gregorianMonthName(month, 'en', 'short')} ${year}\u2069` : `${gregorianMonthName(month, locale)} ${year}`
  return `${hijriMonthName(month, locale)} ${year}${t.ah}`
}

/** The other calendar's month range for the visible month: "Nov – Dec 2026" / «جمادى الآخرة – رجب 1448هـ». */
function otherRange(calendar, weeks, locale) {
  const t = T[locale] ?? T.en
  const inMonth = weeks.flat().filter((c) => !c.outside)
  const a = inMonth[0].iso
  const b = inMonth[inMonth.length - 1].iso
  if (calendar === 'hijri') {
    const da = parseISO(a)
    const db = parseISO(b)
    // Latin months in both languages (lead decision: «Nov – Dec 2026» inside Arabic too).
    const ma = gregorianMonthName(da.getUTCMonth() + 1, 'en', 'short')
    const mb = gregorianMonthName(db.getUTCMonth() + 1, 'en', 'short')
    const ya = da.getUTCFullYear()
    const yb = db.getUTCFullYear()
    const iso = (x) => (locale === 'ar' ? `\u2066${x}\u2069` : x)
    if (ma === mb && ya === yb) return iso(`${ma} ${ya}`)
    return iso(ya === yb ? `${ma} – ${mb} ${yb}` : `${ma} ${ya} – ${mb} ${yb}`)
  }
  const ha = toHijri(a)
  const hb = toHijri(b)
  const ma = hijriMonthName(ha.month, locale)
  const mb = hijriMonthName(hb.month, locale)
  if (ha.month === hb.month) return `${ma} ${hb.year}${t.ah}`
  return ha.year === hb.year ? `${ma} – ${mb} ${hb.year}${t.ah}` : `${ma} ${ha.year} – ${mb} ${hb.year}${t.ah}`
}

/**
 * Calendar (Figma 30:1290) + Calendar Day (30:151). Own grid built from lib/dates monthGrid (not react-day-picker).
 * - calendar: 'hijri' (default) | 'gregorian'. Week starts Sunday. 44 px day cells: main day + the other calendar's day underneath.
 * - mode 'single': selected = ISO, onSelect(iso). mode 'range': selected = { from, to }, onSelect({ from, to }).
 * - disabled(iso) → true greys the day (40% + line-through), not selectable. minDate / maxDate (ISO) too.
 * - States: default · hover · today (bg-accent + primary ring) · selected (bg-primary) · range ends / in range · outside · disabled.
 * - Keyboard: arrows move focus (Left/Right mirrored in RTL), Home/End week, PageUp/PageDown month, Enter/Space selects.
 * - month: optional controlled anchor (any ISO inside the month) with onMonthChange(iso).
 */
export function Calendar({
  calendar = 'hijri',
  mode = 'single',
  selected,
  onSelect,
  today: todayProp,
  disabled,
  minDate,
  maxDate,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const rtl = locale === 'ar'
  const [today] = useState(() => todayProp ?? todayISO())
  const todayIso = todayProp ?? today

  const selFrom = mode === 'range' ? selected?.from : selected
  const selTo = mode === 'range' ? selected?.to : undefined

  const [anchorState, setAnchorState] = useState(() => defaultMonth ?? selFrom ?? todayIso)
  const anchor = monthProp ?? anchorState
  const setAnchor = (iso) => {
    if (monthProp === undefined) setAnchorState(iso)
    onMonthChange?.(iso)
  }

  const ym = monthOf(calendar, anchor)
  const grid = useMemo(() => monthGrid(calendar, ym.year, ym.month), [calendar, ym.year, ym.month])

  const [focusIso, setFocusIso] = useState(null)
  const wantFocus = useRef(false)
  const gridRef = useRef(null)

  const isDisabled = (iso) => (minDate && iso < minDate) || (maxDate && iso > maxDate) || (disabled ? !!disabled(iso) : false)

  // Which day takes the tab stop: focused → selected (if visible) → today (if visible) → first day of month.
  const visible = grid.weeks.flat()
  const inMonth = (iso) => visible.some((c) => c.iso === iso && !c.outside)
  const tabIso =
    (focusIso && inMonth(focusIso) && focusIso) ||
    (selFrom && inMonth(selFrom) && selFrom) ||
    (inMonth(todayIso) && todayIso) ||
    visible.find((c) => !c.outside).iso

  useEffect(() => {
    if (!wantFocus.current) return
    wantFocus.current = false
    gridRef.current?.querySelector(`[data-iso="${tabIso}"]`)?.focus()
  }, [tabIso])

  const moveFocus = (iso) => {
    wantFocus.current = true
    setFocusIso(iso)
    const m = monthOf(calendar, iso)
    if (m.year !== ym.year || m.month !== ym.month) setAnchor(iso)
  }

  const shiftMonth = (delta) => setAnchor(firstOf(calendar, ym.year, ym.month + delta))

  const select = (iso) => {
    if (isDisabled(iso)) return
    setFocusIso(iso)
    if (mode === 'range') {
      if (!selFrom || selTo) onSelect?.({ from: iso, to: undefined })
      else if (iso < selFrom) onSelect?.({ from: iso, to: selFrom })
      else onSelect?.({ from: selFrom, to: iso })
    } else onSelect?.(iso)
    const m = monthOf(calendar, iso)
    if (m.year !== ym.year || m.month !== ym.month) setAnchor(iso)
  }

  const onKeyDown = (e, iso) => {
    const dow = parseISO(iso).getUTCDay()
    let next = null
    switch (e.key) {
      case 'ArrowLeft':
        next = addDays(iso, rtl ? 1 : -1)
        break
      case 'ArrowRight':
        next = addDays(iso, rtl ? -1 : 1)
        break
      case 'ArrowUp':
        next = addDays(iso, -7)
        break
      case 'ArrowDown':
        next = addDays(iso, 7)
        break
      case 'Home':
        next = addDays(iso, -dow)
        break
      case 'End':
        next = addDays(iso, 6 - dow)
        break
      case 'PageUp':
      case 'PageDown': {
        const d = e.key === 'PageUp' ? -1 : 1
        const cur = calendar === 'hijri' ? toHijri(iso) : { day: parseISO(iso).getUTCDate() }
        const first = firstOf(calendar, ym.year, ym.month + d)
        const target = monthOf(calendar, first)
        const g = monthGrid(calendar, target.year, target.month).weeks.flat().filter((c) => !c.outside)
        next = g[Math.min(cur.day, g.length) - 1].iso
        break
      }
      case 'Enter':
      case ' ':
        e.preventDefault()
        select(iso)
        return
      default:
        return
    }
    e.preventDefault()
    moveFocus(next)
  }

  const title = monthTitle(calendar, ym, locale)
  const sub = otherRange(calendar, grid.weeks, locale)

  return (
    <div data-slot="calendar" data-calendar={calendar} className={cn('flex w-full flex-col gap-2', className)} {...props}>
      <div className="flex items-center justify-between gap-2">
        <Button type="button" variant="outline" size="icon-sm" aria-label={t.prev} onClick={() => shiftMonth(-1)}>
          <Icon name="arrow-left-2" />
        </Button>
        <div className="flex min-w-0 flex-col items-center text-center" aria-live="polite">
          <span className="type-label text-foreground">{title}</span>
          <span className="type-caption text-muted-foreground">{sub}</span>
        </div>
        <Button type="button" variant="outline" size="icon-sm" aria-label={t.next} onClick={() => shiftMonth(1)}>
          <Icon name="arrow-right-2" />
        </Button>
      </div>

      <div role="grid" aria-label={title} ref={gridRef} className="flex flex-col">
        <div role="row" className="grid grid-cols-7">
          {t.weekdays.map((w) => (
            <span key={w} role="columnheader" className="flex h-8 items-center justify-center type-caption text-muted-foreground">
              {w}
            </span>
          ))}
        </div>
        {grid.weeks.map((week) => (
          <div role="row" key={week[0].iso} className="grid grid-cols-7 py-0.5">
            {week.map((c) => {
              const dis = isDisabled(c.iso)
              const isToday = c.iso === todayIso
              const isFrom = !!selFrom && c.iso === selFrom
              const isTo = !!selTo && c.iso === selTo
              const isSel = isFrom || isTo
              const inRange = mode === 'range' && selFrom && selTo && c.iso > selFrom && c.iso < selTo
              const rangeBand = mode === 'range' && selFrom && selTo && selFrom !== selTo && (isFrom || isTo)
              return (
                <div
                  role="gridcell"
                  key={c.iso}
                  aria-selected={isSel || inRange || undefined}
                  className={cn(
                    'relative flex justify-center',
                    inRange && 'bg-primary-soft',
                  )}
                >
                  {rangeBand && (
                    <span
                      aria-hidden="true"
                      className={cn('absolute inset-y-0 bg-primary-soft', isFrom ? 'start-1/2 end-0' : 'start-0 end-1/2')}
                    />
                  )}
                  <button
                    type="button"
                    data-iso={c.iso}
                    tabIndex={c.iso === tabIso ? 0 : -1}
                    // aria-disabled (not disabled) so keyboard focus can still land on and pass blocked days.
                    aria-disabled={dis || undefined}
                    aria-current={isToday ? 'date' : undefined}
                    aria-label={formatReadout(c.iso, locale)}
                    onClick={() => select(c.iso)}
                    onKeyDown={(e) => onKeyDown(e, c.iso)}
                    onFocus={() => setFocusIso(c.iso)}
                    className={cn(
                      'relative flex h-11 w-full max-w-11 flex-col items-center justify-center rounded-md outline-none transition-colors tabular-nums',
                      'focus-visible:ring-[3px] focus-visible:ring-ring/50',
                      // Calendar Day 30:151: hover = accent + accent-foreground number; outside = 55% muted.
                      'text-foreground hover:bg-accent hover:text-accent-foreground',
                      c.outside && 'text-muted-foreground opacity-55',
                      isToday && !isSel && 'bg-accent text-primary inset-ring inset-ring-primary',
                      inRange && 'rounded-none text-primary hover:bg-primary-soft hover:text-primary',
                      isSel && 'bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground',
                      dis && 'cursor-not-allowed text-muted-foreground line-through opacity-40 hover:bg-transparent hover:text-muted-foreground',
                    )}
                  >
                    {/* Regular weight except Today / Selected / range ends (Label sm, medium). */}
                    <span className={cn('text-sm/5', (isSel || (isToday && !inRange)) && !dis ? 'font-medium' : 'font-normal')}>{c.day}</span>
                    <span
                      className={cn(
                        'text-xs/4',
                        isSel ? 'text-primary-foreground/80' : c.outside || dis ? 'text-current' : 'text-muted-foreground',
                      )}
                    >
                      {c.altDay}
                    </span>
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
