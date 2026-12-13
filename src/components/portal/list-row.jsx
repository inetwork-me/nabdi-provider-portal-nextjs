import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Separator } from '@/components/ui/separator'

/**
 * Supply-local List row (WAVE2_SCREEN_MAP §2.D #2), composed of DS parts only: there is no DS "Item" set yet, flagged to the design chat.
 * Layout (logical order): icon tile (40, rounded-lg, tone-soft) · text column (Label 16 title + Body sm muted meta, fills) · trailing slot
 * (Button / Progress / value). `py-3 gap-3`, min height 44. Use <ListRows> to get Separators between rows.
 *
 * tone: 'primary' | 'success' | 'warning' | 'destructive' | 'info' | 'secondary' (soft tile + icon colour).
 */
const TONES = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  destructive: 'bg-destructive-soft text-destructive',
  info: 'bg-info-soft text-info',
  secondary: 'bg-muted text-muted-foreground',
}

export function ListRow({ icon, tone = 'primary', title, meta, trailing, below, className, ...props }) {
  return (
    <div data-slot="list-row" className={cn('flex min-h-11 items-center gap-3 py-3', className)} {...props}>
      {icon && (
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg', TONES[tone] ?? TONES.primary)} aria-hidden="true">
          <Icon name={icon} size={20} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="type-label text-foreground">{title}</div>
        {meta && <div className="type-body-sm text-muted-foreground">{meta}</div>}
        {below}
      </div>
      {trailing && <div className="flex shrink-0 items-center gap-2">{trailing}</div>}
    </div>
  )
}

/** Rows with a DS Separator between them (not after the last). */
export function ListRows({ children, className }) {
  const items = Array.isArray(children) ? children.filter(Boolean) : [children]
  return (
    <div data-slot="list-rows" className={cn('flex flex-col', className)}>
      {items.map((child, i) => (
        <div key={child?.key ?? i}>
          {i > 0 && <Separator />}
          {child}
        </div>
      ))}
    </div>
  )
}
