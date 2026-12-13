import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Alert (Figma 13:74). variant: default | info | success | warning | destructive | offer.
 * Box rounded-xl px-4 py-3 gap-3, tone border at /40 (FIGMA). Icon 16 at the logical start (auto per variant,
 * override with `icon`, hide with icon={null}). Optional `action` (e.g. Outline sm Button) sits at the logical end.
 * Offer is for offers only (gold).
 */
const alertVariants = cva('relative flex w-full items-start gap-3 rounded-xl border px-4 py-3', {
  variants: {
    variant: {
      default: 'border-border/40 bg-card text-foreground [&_[data-slot=alert-description]]:text-muted-foreground',
      info: 'border-info/40 bg-info-soft text-info-soft-foreground',
      success: 'border-success/40 bg-success-soft text-success-soft-foreground',
      warning: 'border-warning/40 bg-warning-soft text-warning-soft-foreground',
      destructive: 'border-destructive/40 bg-destructive-soft text-destructive-soft-foreground',
      offer: 'border-offer/40 bg-offer-soft text-offer-soft-foreground',
    },
  },
  defaultVariants: { variant: 'default' },
})

const ICON = {
  default: 'info-circle',
  info: 'info-circle',
  success: 'tick-circle',
  warning: 'danger',
  destructive: 'info-circle',
  offer: 'gift',
}

/** `live`: announce it (role=alert) — only for errors that appear after an action, not static page banners. */
function Alert({ className, variant = 'default', icon, action, live = false, children, ...props }) {
  const iconName = icon === undefined ? ICON[variant] : icon
  return (
    <div
      data-slot="alert"
      data-variant={variant}
      role={live ? 'alert' : undefined}
      className={cn(alertVariants({ variant }), className)}
      {...props}
    >
      {iconName && <Icon name={iconName} size={16} className="mt-0.5" />}
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
      {action && <div className="shrink-0 self-center">{action}</div>}
    </div>
  )
}

function AlertTitle({ className, ...props }) {
  return <div data-slot="alert-title" className={cn('type-label-sm', className)} {...props} />
}

function AlertDescription({ className, ...props }) {
  return <div data-slot="alert-description" className={cn('type-body-sm [&_p]:m-0', className)} {...props} />
}

export { Alert, AlertTitle, AlertDescription, alertVariants }
