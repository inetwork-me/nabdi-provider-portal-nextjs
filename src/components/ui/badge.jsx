import * as React from 'react'
import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Badge (Figma 8:146): variant × tone (solid | soft). Default = primary soft.
 * h-5 px-2 rounded-md Label xs (AR line-height 20 → 24 high). The border is drawn as an inset ring
 * so it never changes the height. Offer only for offers/points; Sale only for discounts.
 */
const badgeVariants = cva(
  [
    'inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden whitespace-nowrap rounded-md px-2 py-0.5 type-label-xs',
    'min-h-5 transition-[color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/50 outline-none',
    "[&>svg]:pointer-events-none [&>svg:not([class*='size-'])]:size-3",
  ],
  {
    variants: {
      variant: {
        primary: '',
        secondary: '',
        outline: 'inset-ring inset-ring-border text-foreground',
        success: '',
        warning: '',
        info: '',
        destructive: '',
        offer: '',
        sale: '',
      },
      tone: { solid: '', soft: '' },
    },
    compoundVariants: [
      { variant: 'primary', tone: 'solid', className: 'bg-primary text-primary-foreground' },
      { variant: 'primary', tone: 'soft', className: 'bg-primary-soft text-primary' },
      { variant: 'secondary', tone: 'solid', className: 'bg-secondary text-secondary-foreground' },
      { variant: 'secondary', tone: 'soft', className: 'bg-muted text-muted-foreground inset-ring inset-ring-border' },
      { variant: 'success', tone: 'solid', className: 'bg-success text-success-foreground' },
      { variant: 'success', tone: 'soft', className: 'bg-success-soft text-success-soft-foreground' },
      { variant: 'warning', tone: 'solid', className: 'bg-warning text-warning-foreground' },
      { variant: 'warning', tone: 'soft', className: 'bg-warning-soft text-warning-soft-foreground' },
      { variant: 'info', tone: 'solid', className: 'bg-info text-info-foreground' },
      { variant: 'info', tone: 'soft', className: 'bg-info-soft text-info-soft-foreground' },
      { variant: 'destructive', tone: 'solid', className: 'bg-destructive text-destructive-foreground' },
      { variant: 'destructive', tone: 'soft', className: 'bg-destructive-soft text-destructive-soft-foreground' },
      { variant: 'offer', tone: 'solid', className: 'bg-offer text-offer-foreground' },
      { variant: 'offer', tone: 'soft', className: 'bg-offer-soft text-offer-soft-foreground' },
      { variant: 'sale', tone: 'solid', className: 'bg-sale text-sale-foreground' },
      { variant: 'sale', tone: 'soft', className: 'bg-destructive-soft text-destructive-soft-foreground' },
    ],
    defaultVariants: { variant: 'primary', tone: 'soft' },
  },
)

// shadcn names used by generated components → Nabdi names.
const ALIAS = { default: 'primary' }

function Badge({ className, variant = 'primary', tone = 'soft', asChild = false, ...props }) {
  const Comp = asChild ? Slot.Root : 'span'
  const v = ALIAS[variant] ?? variant
  return (
    <Comp
      data-slot="badge"
      data-variant={v}
      data-tone={tone}
      className={cn(badgeVariants({ variant: v, tone }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
