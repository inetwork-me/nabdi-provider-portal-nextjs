import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Icon tile (portal composition, WAVE6_MAP §9): soft tone square, radius-lg, icon centred.
 * size 40 (icon 20) by default; 32 (icon 16) for dense rows. Decorative: aria-hidden.
 * tone: 'primary' | 'success' | 'warning' | 'destructive' | 'info' | 'secondary'.
 */
const TONES = {
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  destructive: 'bg-destructive-soft text-destructive',
  info: 'bg-info-soft text-info',
  secondary: 'bg-muted text-muted-foreground',
}

export function IconTile({ icon, tone = 'primary', size = 40, className }) {
  return (
    <span
      data-slot="icon-tile"
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg',
        size === 32 ? 'size-8' : 'size-10',
        TONES[tone] ?? TONES.primary,
        className,
      )}
    >
      <Icon name={icon} size={size === 32 ? 16 : 20} />
    </span>
  )
}
