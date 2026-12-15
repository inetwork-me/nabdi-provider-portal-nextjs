'use client'

// Rating breakdown (composition C5a; Reviews 2012:54 / EN 2017:3234). Amber (`warning`) only — never gold.
// RatingSummary: big number (H1) + DS Rating Stars 20 (v1.1 #5, DS 134:766: filled amber, partial from the start;
// replaces the drawn outlines — DS wins) + «من 1,284 تقييم», then one row per star
// (5 → 1): star number Caption at the start, DS Progress track h-1.5 bg-muted with an amber fill from the logical start
// (width = count / largest count, as drawn: 892 fills the track), count Caption muted at the end.
// AspectBars («وش يقولون عنكم»): label Body sm + value Label sm at the end, full-width h-1 amber bar (value / 5).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { RatingStars } from '@/components/nabdi/rating-stars'
import { formatNumber } from '@/lib/format'
import { LoadTrack } from './load-bar'

const T = {
  from: { ar: (n) => `من ${n} تقييم`, en: (n) => `from ${n} reviews` },
  outOf: { ar: (v) => `${v} من 5`, en: (v) => `${v} out of 5` },
  stars: { ar: (s, n) => `${s} نجوم: ${n} تقييم`, en: (s, n) => `${s} stars: ${n} reviews` },
}

/** The summary stars (DS Rating Stars 20), decorative here: the big number carries the «4.6 من 5» label. */
export function StarRow({ value = 5, size = 20, className }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex', className)}>
      <RatingStars value={value} size={size} />
    </span>
  )
}

/** average (4.6), total (1284), counts { 5: 892, 4: 241, 3: 78, 2: 41, 1: 32 }. */
export function RatingBreakdown({ average, total, counts = {}, className }) {
  const locale = useLocale()
  const max = Math.max(1, ...[5, 4, 3, 2, 1].map((s) => counts[s] ?? 0))
  const avg = Number(average).toFixed(1)
  return (
    <div data-slot="rating-breakdown" className={cn('flex flex-col gap-4', className)}>
      <div className="flex items-center gap-3">
        <span className="type-h1 tabular-nums text-foreground" aria-label={T.outOf[locale](avg)}>
          <bdi>{avg}</bdi>
        </span>
        <div className="flex flex-col gap-0.5">
          <StarRow value={average} />
          <span className="type-caption text-muted-foreground">{T.from[locale](formatNumber(total))}</span>
        </div>
      </div>
      <ul className="flex flex-col gap-2">
        {[5, 4, 3, 2, 1].map((s) => {
          const n = counts[s] ?? 0
          return (
            <li key={s} className="flex items-center gap-3" aria-label={T.stars[locale](s, formatNumber(n))}>
              <span aria-hidden="true" className="w-3 shrink-0 text-center type-caption tabular-nums text-foreground">
                {s}
              </span>
              <LoadTrack value={n / max} amber className="flex-1" aria-hidden="true" />
              <span aria-hidden="true" className="w-8 shrink-0 text-end type-caption tabular-nums text-muted-foreground">
                {formatNumber(n)}
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** items: [{ key, label, value }] with value out of 5. */
export function AspectBars({ items = [], className }) {
  const locale = useLocale()
  return (
    <ul data-slot="aspect-bars" className={cn('flex flex-col gap-4', className)}>
      {items.map((it) => (
        <li key={it.key ?? it.label} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="type-body-sm text-foreground">{it.label}</span>
            <span className="type-label-sm tabular-nums text-foreground" aria-label={T.outOf[locale](Number(it.value).toFixed(1))}>
              <bdi>{Number(it.value).toFixed(1)}</bdi>
            </span>
          </div>
          <LoadTrack value={it.value / 5} amber className="h-1" aria-hidden="true" />
        </li>
      ))}
    </ul>
  )
}
