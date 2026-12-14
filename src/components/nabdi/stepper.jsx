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
 * align: 'even' (default, Supply: each step takes an equal column) | 'edges' (Booking Stepper 39:509 / 39:540: steps hug
 * their label, first and last sit on the edges, connectors fill the space between — the portal New booking flow).
 * onStepClick(i): done steps become buttons back to that step ("completed steps are links back", Figma description).
 */
const COPY = {
  ar: { step: (n, t) => `الخطوة ${n} من ${t}`, done: 'خلصت', current: 'الحالية' },
  en: { step: (n, t) => `Step ${n} of ${t}`, done: 'completed', current: 'current' },
}

function Marker({ state, i }) {
  return (
    <span
      className={cn(
        'relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full type-label-sm tabular-nums',
        state === 'done' && 'bg-primary text-primary-foreground',
        state === 'current' && 'border-2 border-primary bg-primary-soft text-primary',
        state === 'upcoming' && 'border border-border bg-card text-muted-foreground',
      )}
    >
      {state === 'done' ? <Icon name="nabdi-check" size={16} /> : i + 1}
    </span>
  )
}

function StepLabel({ s, state, t }) {
  return (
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
  )
}

/** Booking Stepper look: hug-width steps, flex-1 connectors between them (Figma 39:509 / 39:540). */
function Edges({ steps, current, t, label, onStepClick, className }) {
  return (
    <ol aria-label={label} className={cn('flex w-full items-start', className)}>
      {steps.map((s, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'upcoming'
        const body = (
          <>
            <Marker state={state} i={i} />
            <StepLabel s={s} state={state} t={t} />
          </>
        )
        return [
          <li key={`s${i}`} aria-current={state === 'current' ? 'step' : undefined} className="flex shrink-0 flex-col items-center gap-1.5 text-center whitespace-nowrap">
            {state === 'done' && onStepClick ? (
              <button
                type="button"
                onClick={() => onStepClick(i)}
                className="flex flex-col items-center gap-1.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>span:last-child]:hover:underline"
              >
                {body}
              </button>
            ) : (
              body
            )}
          </li>,
          i < steps.length - 1 && (
            <li key={`c${i}`} role="presentation" aria-hidden="true" className="flex h-8 min-w-4 flex-1 items-center">
              <span className={cn('h-0.5 w-full rounded-full', i < current ? 'bg-primary' : 'bg-border')} />
            </li>
          ),
        ]
      })}
    </ol>
  )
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
      {/* Fill = finished steps (768 New booking 29:10641: step 4 of 5 ≈ 60%). */}
      <Progress value={(Math.min(current, steps.length) / steps.length) * 100} aria-label={t.step(n, steps.length)} />
    </div>
  )
}

export function Stepper({ steps, current = 0, variant = 'responsive', align = 'even', onStepClick, label, className }) {
  const t = COPY[useLocale()] ?? COPY.en
  const p = { steps, current, t, label, onStepClick }
  const Row = align === 'edges' ? Edges : Horizontal
  if (variant === 'horizontal') return <Row {...p} className={className} />
  if (variant === 'compact') return <Compact {...p} className={className} />
  return (
    <div className={className}>
      <Row {...p} className="hidden md:flex" />
      <Compact {...p} className="md:hidden" />
    </div>
  )
}
