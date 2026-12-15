import { cn } from '@/lib/utils'

/**
 * Numbered step list (portal composition, WAVE6_MAP §9): round 22 number chip (primary-soft) + caption text.
 * Used by the Bank change steps (size="caption": caption, muted, as Figma 2024:4369 draws) and the Help article
 * sheet (body sm, foreground). Steps are strings or nodes, in reading order. Numbers are Latin digits.
 */
export function StepList({ steps = [], size = 'body', className }) {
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
          <span className={size === 'caption' ? 'type-caption text-muted-foreground' : 'type-body-sm text-foreground'}>{step}</span>
        </li>
      ))}
    </ol>
  )
}
