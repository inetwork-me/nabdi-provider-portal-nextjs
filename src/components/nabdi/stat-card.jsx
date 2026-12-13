import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'

/**
 * Stat Card (Figma 42:387). Label (Body sm muted) + icon tile (size-9 primary-soft, 18 px primary) at the logical end,
 * value (Heading 2, Latin digits), delta Badge soft + caption ("vs last week").
 * tone follows MEANING, not direction: fewer expired boxes is `success` even with trend="down".
 * Default tone: up → success, down → destructive, neutral → secondary (muted + border).
 * Rows: 4 per row desktop, 2 tablet (gap 24 / 16); h-full so a row is equal height. No chart inside.
 */
const DEFAULT_TONE = { up: 'success', down: 'destructive', neutral: 'secondary' }

export function StatCard({ label, icon, value, delta, trend = 'neutral', tone, caption, className, ...props }) {
  return (
    <div
      data-slot="stat-card"
      data-trend={trend}
      className={cn('flex h-full min-h-[166px] flex-col gap-2 rounded-xl border border-border bg-card p-5 text-card-foreground shadow-sm', className)}
      {...props}
    >
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 pt-1 type-body-sm text-muted-foreground">{label}</div>
        {icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-primary" aria-hidden="true">
            <Icon name={icon} size={18} />
          </span>
        )}
      </div>
      <div className="type-h2 tabular-nums text-foreground">
        <bdi>{value}</bdi>
      </div>
      {(delta || caption) && (
        <div className="mt-auto flex flex-wrap items-center gap-2">
          {delta && (
            <Badge variant={tone ?? DEFAULT_TONE[trend]} tone="soft">
              <bdi dir="ltr">{delta}</bdi>
            </Badge>
          )}
          {caption && <span className="type-caption text-muted-foreground">{caption}</span>}
        </div>
      )}
    </div>
  )
}
