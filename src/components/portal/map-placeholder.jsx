'use client'

// Map placeholder (composition C4; Visit detail «وين وصل» 2027:2910, Daily dispatch «على الخريطة» 2025:54).
// No real map in v1 (the map provider comes later): a rounded-lg canvas, bg-card "roads" between bg-muted rounded-md
// blocks (4 × 3 grid of varied widths), pins on top. A map is geographic, so the canvas never mirrors: it is dir="ltr"
// and pins are placed by x/y % from its top-left. Pin = 24 circle, 2 px card ring, 14 icon in white; optional label
// chip (Caption on a card pill) after it. Legend (dot 8 + Caption) and stats row (icon 16 muted + Body sm) are optional.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

export const PIN_KINDS = {
  practitioner: { icon: 'car', bg: 'bg-info', label: { ar: 'ممارس', en: 'Practitioner' } },
  idle: { icon: 'profile-circle', bg: 'bg-info', label: { ar: 'ممارس', en: 'Practitioner' } },
  home: { icon: 'location', bg: 'bg-warning', label: { ar: 'بيت المريضة', en: "Patient's home" } },
  awaiting: { icon: 'location', bg: 'bg-warning', label: { ar: 'بانتظار التوزيع', en: 'Awaiting assignment' } },
  late: { icon: 'car', bg: 'bg-destructive', label: { ar: 'متأخر', en: 'Late' } },
  branch: { icon: 'hospital', bg: 'bg-primary', label: { ar: 'الفرع', en: 'Branch' } },
  // v1.2 vehicles: a vehicle is a rounded square (label = its code); a route stop shows its number; base = «المقر».
  vehicle: { icon: 'car', bg: 'bg-primary', square: true, label: { ar: 'مركبة', en: 'Vehicle' } },
  // Figma: the current stop is blue, later stops grey.
  stop: { icon: null, bg: 'bg-muted-foreground', label: { ar: 'محطة', en: 'Stop' } },
  base: { icon: 'hospital', bg: 'bg-primary', label: { ar: 'المقر', en: 'Base' } },
}

// Blocks: 4 columns × 3 rows (fr), as drawn on the visit map.
const COLS = 'grid-cols-[1.15fr_1.8fr_1.3fr_1fr]'
const ROWS = 'grid-rows-[0.95fr_1fr_0.75fr]'

/**
 * pins: [{ key, kind, x, y, label? }] (x/y in % of the canvas; label: chip text or true for the kind's default).
 * height (px, default 280). legend: [kind…] to list under the map. stats: [{ icon, text }]. ariaLabel: canvas summary.
 */
export function MapPlaceholder({ pins = [], height = 280, legend, stats, ariaLabel, className }) {
  const locale = useLocale()
  const summary =
    ariaLabel ??
    pins
      .map((p) => (typeof p.label === 'string' ? `${PIN_KINDS[p.kind].label[locale]}: ${p.label}` : PIN_KINDS[p.kind].label[locale]))
      .join(' · ')
  return (
    <div data-slot="map-placeholder" className={cn('flex flex-col gap-4', className)}>
      <div dir="ltr" role="img" aria-label={summary} className="relative overflow-hidden rounded-lg bg-card" style={{ height }}>
        <div className={cn('absolute inset-0 grid gap-2.5', COLS, ROWS)} aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} className="rounded-md bg-muted" />
          ))}
        </div>
        {pins.map((p, i) => {
          const k = PIN_KINDS[p.kind] ?? PIN_KINDS.practitioner
          const text = p.kind === 'stop' ? (p.name ? `${p.label} · ${p.name[locale] ?? p.name}` : null) : p.label === true ? k.label[locale] : p.label
          return (
            <span
              key={p.key ?? i}
              aria-hidden="true"
              // Near the right edge the chip goes before the pin so it isn't cut off (the canvas clips overflow).
              className={cn('absolute flex -translate-y-1/2 items-center gap-1', p.x > 78 ? 'flex-row-reverse translate-x-[calc(-100%+0.75rem)]' : '-translate-x-3')}
              style={{ left: `${p.x}%`, top: `${p.y}%` }}
            >
              <span className={cn('flex size-6 items-center justify-center text-primary-foreground ring-2 ring-card', k.square ? 'rounded-md' : 'rounded-full', p.late && p.kind === 'vehicle' ? 'bg-destructive' : p.current && p.kind === 'stop' ? 'bg-info' : k.bg)}>
                {k.icon ? <Icon name={k.icon} size={14} /> : <span className="type-caption font-semibold">{p.label}</span>}
              </span>
              {text && (
                <span dir="auto" className="whitespace-nowrap rounded-full bg-card px-1.5 type-caption text-foreground">
                  {text}
                </span>
              )}
            </span>
          )
        })}
      </div>

      {legend?.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {legend.map((kind) => (
            <li key={kind} className="flex items-center gap-1.5 type-caption text-muted-foreground">
              <span aria-hidden="true" className={cn('size-2', PIN_KINDS[kind].square ? 'rounded-[2px]' : 'rounded-full', PIN_KINDS[kind].bg)} />
              {PIN_KINDS[kind].label[locale]}
            </li>
          ))}
        </ul>
      )}

      {stats?.length > 0 && (
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-2">
          {stats.map((s, i) => (
            <li key={i} className="flex items-center gap-1.5 type-body-sm text-foreground">
              <Icon name={s.icon} size={16} className="text-muted-foreground" />
              {s.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
