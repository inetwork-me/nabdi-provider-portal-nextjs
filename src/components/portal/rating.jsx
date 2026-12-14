'use client'

// Rating (map §1.3, Figma B 2026:3712): outline iconsax `star-1` in text-warning (amber, never gold) + the value.
// RatingInput (Rate dialog 141:4533): 5 `star-1` icons, amber when selected, muted when not; fills from the logical
// start. Keyboard: a radiogroup — arrows move (mirrored in RTL by Radix-like logic below), Home/End, 1–5 keys.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

const T = {
  outOf: { ar: (v) => `${v} من 5`, en: (v) => `${v} out of 5` },
  stars: { ar: (n) => (n === 1 ? 'نجمة وحدة' : n === 2 ? 'نجمتين' : `${n} نجوم`), en: (n) => `${n} star${n > 1 ? 's' : ''}` },
}

/** Outline star + "4.7" (+ optional suffix like "· 41"). */
export function Rating({ value, decimals = 1, suffix, className }) {
  const locale = useLocale()
  const v = Number(value).toFixed(decimals)
  return (
    // LTR in both languages: the star sits left of the value as drawn (AR «4.9 ☆», EN "☆ 4.9").
    <span dir="ltr" className={cn('inline-flex items-center gap-1 tabular-nums', className)} aria-label={T.outOf[locale](v)}>
      <Icon name="star-1" size={16} aria-hidden="true" className="shrink-0 text-warning" />
      <span aria-hidden="true">
        <bdi>{v}</bdi>
        {suffix}
      </span>
    </span>
  )
}

/** 5-star input. value 0–5; onChange(n). label = the criterion (used for the group's aria-label). */
export function RatingInput({ value = 0, onChange, label, size = 20, disabled, className }) {
  const locale = useLocale()
  const refs = React.useRef([])
  const rtl = locale === 'ar'
  const set = (n) => {
    const v = Math.max(1, Math.min(5, n))
    onChange?.(v)
    refs.current[v - 1]?.focus()
  }
  const onKeyDown = (e) => {
    const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'
    const back = rtl ? 'ArrowRight' : 'ArrowLeft'
    if (e.key === fwd || e.key === 'ArrowUp') set((value || 0) + 1)
    else if (e.key === back || e.key === 'ArrowDown') set((value || 1) - 1)
    else if (e.key === 'Home') set(1)
    else if (e.key === 'End') set(5)
    else if (/^[1-5]$/.test(e.key)) set(Number(e.key))
    else return
    e.preventDefault()
  }
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} className={cn('inline-flex items-center gap-1', className)} onKeyDown={onKeyDown}>
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value
        const tabbable = value ? n === value : n === 1
        return (
          <button
            key={n}
            ref={(el) => (refs.current[n - 1] = el)}
            type="button"
            role="radio"
            aria-checked={n === value}
            aria-label={T.stars[locale](n)}
            tabIndex={tabbable ? 0 : -1}
            disabled={disabled}
            onClick={() => onChange?.(n)}
            className="inline-flex items-center justify-center rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:size-11"
          >
            <Icon name="star-1" size={size} className={on ? 'text-warning' : 'text-muted-foreground'} />
          </button>
        )
      })}
    </div>
  )
}
