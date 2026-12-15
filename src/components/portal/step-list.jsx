import { cn } from '@/lib/utils'

/**
 * Numbered step list (portal composition, WAVE6_MAP §9): round 22 number chip (primary-soft) + caption text.
 * Used by the Bank change steps and the Help article sheet. Steps are strings or nodes, in reading order.
 * Numbers are Latin digits.
 */
export function StepList({ steps = [], className }) {
  return (
    <ol data-slot="step-list" className={cn('flex flex-col gap-3', className)}>
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-px flex size-[22px] shrink-0 items-center justify-center rounded-full bg-primary-soft type-label-xs text-primary tabular-nums"
          >
            {i + 1}
          </span>
          <span className="type-body-sm text-foreground">{step}</span>
        </li>
      ))}
    </ol>
  )
}
