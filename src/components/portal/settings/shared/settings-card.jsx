'use client'
// Settings building blocks (portal compositions, WAVE6_MAP §9), shared by builders A and B.
// - SettingsCard: DS Card with a head (optional icon tile · title + description · badge · actions at the end).
// - InfoRow: label / value row (label Body sm muted at the start, value Label at the end; values in <bdi>).
// - ReadOnlyTip: wraps a disabled control with the «هذي لمدير النظام بس» tooltip (uses portal Blocked).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { IconTile } from '@/components/portal/icon-tile'
import { Blocked } from '@/components/portal/bookings/case/blocked'

export function SettingsCard({ icon, tone, title, description, badge, actions, className, contentClassName, children, ...props }) {
  return (
    <Card data-slot="settings-card" className={cn('h-full gap-4', className)} {...props}>
      {(title || actions) && (
        <div className="flex flex-wrap items-start gap-3 px-6">
          {icon && <IconTile icon={icon} tone={tone} />}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="type-title text-foreground">{title}</h2>
              {badge}
            </div>
            {description && <p className="type-body-sm text-muted-foreground">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}
      <CardContent className={cn('flex flex-1 flex-col gap-4', contentClassName)}>{children}</CardContent>
    </Card>
  )
}

export function InfoRow({ label, value, hint, className }) {
  return (
    <div data-slot="info-row" className={cn('flex min-h-11 items-center justify-between gap-4 py-2', className)}>
      <div className="flex min-w-0 flex-col">
        <span className="type-body-sm text-muted-foreground">{label}</span>
        {hint && <span className="type-caption text-muted-foreground">{hint}</span>}
      </div>
      <span className="type-label text-end text-foreground">
        <bdi>{value}</bdi>
      </span>
    </div>
  )
}

/** reason: false/null → renders children as is. true → the default org-only tip. string → that tip. */
export function ReadOnlyTip({ reason, label, className, children }) {
  const t = useTranslations('settings')
  if (!reason) return children
  const text = typeof reason === 'string' ? reason : t('readOnlyTip')
  return (
    <Blocked reason={text} label={label ?? text} className={className}>
      {children}
    </Blocked>
  )
}
