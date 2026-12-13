'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Progress } from '@/components/ui/progress'

/**
 * Status Stepper — generic form of Booking Stepper (Figma 39:585). Supply uses it for RFQ and PO statuses.
 * steps = [{ label }], current = index of the current step (0-based; steps before it are done).
 * variant: 'responsive' (Horizontal from md, Compact below) | 'horizontal' | 'compact'.
 * Markers: done = primary + check · current = primary-soft + 2 px primary ring + number · upcoming = card + border + muted number.
 * Connectors 2 px: primary when done, border when upcoming. Step order mirrors in RTL.
 */
const COPY = {
  ar: { step: (n, t) => `الخطوة ${n} من ${t}`, done: 'خلصت', current: 'الحالية' },
  en: { step: (n, t) => `Step ${n} of ${t}`, done: 'completed', current: 'current' },
}

function Horizontal({ steps, current, t, label, className }) {
  return (
    <ol aria-label={label} className={cn('flex w-full items-start', className)}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'upcoming'
        return (
          <li
            key={i}
            aria-current={state === 'current' ? 'step' : undefined}
            className={cn(
              'relative flex flex-1 flex-col items-center gap-1.5 text-center',
              // connector to the next step (logical direction)
              i < steps.length - 1 &&
                'after:absolute after:start-[calc(50%+20px)] after:top-[15px] after:h-0.5 after:w-[calc(100%-40px)] after:rounded-full',
              i < current ? 'after:bg-primary' : 'after:bg-border',
            )}
          >
            <span
              className={cn(
                'relative z-10 flex size-8 items-center justify-center rounded-full type-label-sm tabular-nums',
                state === 'done' && 'bg-primary text-primary-foreground',
                state === 'current' && 'border-2 border-primary bg-primary-soft text-primary',
                state === 'upcoming' && 'border border-border bg-card text-muted-foreground',
              )}
            >
              {state === 'done' ? <Icon name="nabdi-check" size={16} /> : i + 1}
            </span>
            <span
              className={cn(
                'px-1',
                state === 'done' && 'type-body-sm text-foreground',
                state === 'current' && 'type-label-sm text-foreground',
                state === 'upcoming' && 'type-body-sm text-muted-foreground',
              )}
            >
              {s.label}
              {state !== 'upcoming' && <span className="sr-only"> ({state === 'done' ? t.done : t.current})</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function Compact({ steps, current, t, className }) {
  const n = Math.min(current + 1, steps.length)
  return (
    <div className={cn('flex w-full flex-col gap-2', className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="type-body-sm text-muted-foreground">{t.step(n, steps.length)}</span>
        <span className="type-label-sm text-foreground">{steps[current]?.label}</span>
      </div>
      <Progress value={(n / steps.length) * 100} aria-label={t.step(n, steps.length)} />
    </div>
  )
}

export function Stepper({ steps, current = 0, variant = 'responsive', label, className }) {
  const t = COPY[useLocale()] ?? COPY.en
  const p = { steps, current, t, label }
  if (variant === 'horizontal') return <Horizontal {...p} className={className} />
  if (variant === 'compact') return <Compact {...p} className={className} />
  return (
    <div className={className}>
      <Horizontal {...p} className="hidden md:flex" />
      <Compact {...p} className="md:hidden" />
    </div>
  )
}
