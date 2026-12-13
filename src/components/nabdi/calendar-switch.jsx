'use client'

import { useCallback, useRef, useSyncExternalStore } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'

const T = {
  ar: { hijri: 'هجري', gregorian: 'ميلادي', label: 'نوع التقويم' },
  en: { hijri: 'Hijri', gregorian: 'Gregorian', label: 'Calendar' },
}
const KEY = 'nabdi.calendar'
const EVT = 'nabdi-calendar-change'

function read() {
  try {
    const v = window.localStorage.getItem(KEY)
    return v === 'gregorian' ? 'gregorian' : 'hijri'
  } catch {
    return 'hijri'
  }
}
function subscribe(cb) {
  const onStorage = (e) => {
    if (!e.key || e.key === KEY) cb()
  }
  window.addEventListener('storage', onStorage)
  window.addEventListener(EVT, cb)
  return () => {
    window.removeEventListener('storage', onStorage)
    window.removeEventListener(EVT, cb)
  }
}

/**
 * The user's calendar choice ('hijri' default | 'gregorian'), remembered in localStorage and shared by every
 * Date Field / Date Picker on the page. Returns [calendar, setCalendar].
 */
export function useCalendarPreference() {
  const value = useSyncExternalStore(subscribe, read, () => 'hijri')
  const set = useCallback((next) => {
    try {
      window.localStorage.setItem(KEY, next)
    } catch {
      /* private mode: keep it in memory only */
    }
    window.dispatchEvent(new Event(EVT))
  }, [])
  return [value, set]
}

/**
 * Calendar Switch (Figma 31:737): segmented «هجري / ميلادي» · Hijri / Gregorian.
 * Track bg-muted rounded-md p-[3px] gap-1; active segment bg-card rounded-sm shadow-xs (Label sm foreground).
 * Arrow keys move between the two options (mirrored in RTL by the browser's tab order).
 */
export function CalendarSwitch({ value = 'hijri', onValueChange, className }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const refs = useRef({})
  const options = ['hijri', 'gregorian']
  const onKeyDown = (e) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(e.key)) return
    e.preventDefault()
    const next = value === 'hijri' ? 'gregorian' : 'hijri'
    onValueChange?.(next)
    refs.current[next]?.focus()
  }
  return (
    <div
      role="radiogroup"
      aria-label={t.label}
      data-slot="calendar-switch"
      className={cn('flex w-full gap-1 rounded-md bg-muted p-[3px]', className)}
    >
      {options.map((opt) => {
        const active = value === opt
        return (
          <button
            key={opt}
            ref={(el) => {
              refs.current[opt] = el
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onKeyDown={onKeyDown}
            onClick={() => onValueChange?.(opt)}
            className={cn(
              'flex h-7.5 flex-1 items-center justify-center rounded-sm px-3 type-label-sm outline-none transition-[color,background-color,box-shadow]',
              'focus-visible:ring-[3px] focus-visible:ring-ring/50',
              active ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t[opt]}
          </button>
        )
      })}
    </div>
  )
}
