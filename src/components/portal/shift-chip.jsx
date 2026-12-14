'use client'

// Shift chip (composition C3a; Schedule › Staff schedules 2007:1075 / 768 2007:1868 / EN 2016:8579).
// Fills its grid cell: rounded-md px-2 py-1.5, line 1 Label xs (kind), line 2 Caption (hours / detail).
// morning primary-soft + text-primary · evening info-soft + info-soft-foreground · leave warning-soft ·
// conflict destructive-soft + 1 px destructive border + `info-circle` 12 after the label · off = dashed border,
// centred Caption muted «راحة» · closed = muted cell «مغلق» (Fri). compact (768) = line 1 only; inside a StaffWeekGrid
// the container query hides line 2 by itself. A chip with onClick is a button (44 px target below md).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

export const SHIFT_KINDS = {
  morning: { tone: 'bg-primary-soft text-primary', label: { ar: 'صباحي', en: 'Morning' } },
  evening: { tone: 'bg-info-soft text-info-soft-foreground', label: { ar: 'مسائي', en: 'Evening' } },
  leave: { tone: 'bg-warning-soft text-warning-soft-foreground', label: { ar: 'إجازة', en: 'Leave' } },
  conflict: { tone: 'border border-destructive bg-destructive-soft text-destructive', label: { ar: 'تعارض', en: 'Conflict' } },
  off: { tone: 'border border-dashed border-border text-muted-foreground', label: { ar: 'راحة', en: 'Day off' } },
  closed: { tone: 'bg-muted text-muted-foreground', label: { ar: 'مغلق', en: 'Closed' } },
}

/** Legend dots (dot 8 + Caption muted): صباحي · مسائي · إجازة · تعارض. */
export const SHIFT_LEGEND = [
  { kind: 'morning', dot: 'bg-primary' },
  { kind: 'evening', dot: 'bg-info' },
  { kind: 'leave', dot: 'bg-warning' },
  { kind: 'conflict', dot: 'bg-destructive' },
]

export function ShiftLegend({ className }) {
  const locale = useLocale()
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1', className)}>
      {SHIFT_LEGEND.map((l) => (
        <li key={l.kind} className="flex items-center gap-1.5 type-caption text-muted-foreground">
          <span aria-hidden="true" className={cn('size-2 rounded-full', l.dot)} />
          {SHIFT_KINDS[l.kind].label[locale]}
        </li>
      ))}
    </ul>
  )
}

/** kind, label (line 1 override, e.g. «إجازة مرضية»), detail (line 2, e.g. «8:00 ص إلى 4:00 م»), compact, onClick. */
export function ShiftChip({ kind = 'morning', label, detail, compact = false, onClick, className, ...props }) {
  const locale = useLocale()
  const k = SHIFT_KINDS[kind] ?? SHIFT_KINDS.morning
  const line1 = label ?? k.label[locale]
  const centred = kind === 'off' || kind === 'closed'
  const Comp = onClick ? 'button' : 'div'
  return (
    <Comp
      data-slot="shift-chip"
      data-kind={kind}
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      aria-label={onClick ? [line1, detail].filter(Boolean).join(' · ') : undefined}
      className={cn(
        'flex h-full min-h-12 w-full flex-col gap-0.5 rounded-md px-2 py-1.5 text-start outline-none @max-3xl/staff:px-1',
        centred ? 'items-center justify-center' : 'justify-start',
        onClick && 'cursor-pointer transition-[filter,box-shadow] hover:brightness-[0.97] focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:min-h-11',
        k.tone,
        className,
      )}
      {...props}
    >
      {/* One line, as drawn at 768 (2007:1868): «إجازة مرضية» / "Sick leave" never wraps in the narrow day column. */}
      <span className={cn('flex items-center gap-1 whitespace-nowrap', centred ? 'type-caption' : 'type-label-xs')}>
        {line1}
        {kind === 'conflict' && <Icon name="info-circle" size={12} />}
      </span>
      {detail && !compact && !centred && (
        <span className="type-caption @max-3xl/staff:hidden">
          <bdi>{detail}</bdi>
        </span>
      )}
    </Comp>
  )
}
