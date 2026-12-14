import * as React from 'react'
import { cva } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'

/**
 * Nabdi Button (Figma 6:2050) + Icon Button (6:2723).
 * Sizes: sm 32 · default 36 · lg 40 · xl 48 (rounded-lg, Label 16, icons 20) · icon-sm 32 · icon 36 · icon-lg 40 · icon-xl 48.
 * shape="round" → rounded-full. loading → Spinner at the start + disabled + opacity-80.
 * Icon-only buttons need an aria-label. Text buttons in screens: Outline, never Ghost. Offer (gold) only for offers.
 * data-demo="hover" | "focus" forces the look for the DS showcase.
 */
const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md border border-transparent type-label-sm outline-none select-none',
    'transition-[color,background-color,border-color,box-shadow,opacity]',
    'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50',
    'data-[demo=focus]:border-ring data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
    'disabled:pointer-events-none disabled:opacity-50 data-[loading=true]:opacity-80',
    'aria-invalid:border-destructive aria-invalid:ring-destructive/25',
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90 data-[demo=hover]:bg-primary/90',
        gradient: [
          'bg-linear-135 from-gradient-from to-gradient-to text-primary-foreground shadow-brand',
          'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-white/0 after:transition-colors',
          'hover:after:bg-white/8 data-[demo=hover]:after:bg-white/8',
        ],
        secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/90 data-[demo=hover]:bg-secondary/90',
        outline:
          'border-input bg-card text-foreground shadow-xs hover:bg-accent hover:text-accent-foreground data-[demo=hover]:bg-accent data-[demo=hover]:text-accent-foreground',
        ghost:
          'text-foreground hover:bg-accent hover:text-accent-foreground data-[demo=hover]:bg-accent data-[demo=hover]:text-accent-foreground',
        destructive: [
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 data-[demo=hover]:bg-destructive/90',
          'focus-visible:border-destructive focus-visible:ring-destructive/25 data-[demo=focus]:border-destructive data-[demo=focus]:ring-destructive/25',
        ],
        link: 'text-primary underline-offset-4 hover:underline data-[demo=hover]:underline',
        offer: 'bg-offer text-offer-foreground hover:bg-offer/90 data-[demo=hover]:bg-offer/90',
      },
      size: {
        sm: 'h-8 gap-1.5 px-3 max-lg:h-11',
        default: 'h-9 gap-2 px-4 max-lg:h-11',
        lg: 'h-10 gap-2 px-6 max-lg:h-11',
        xl: "h-12 gap-2 rounded-lg px-6 type-label [&_svg:not([class*='size-'])]:size-5",
        'icon-sm': 'size-8 p-0 max-lg:size-11',
        icon: 'size-9 p-0 max-lg:size-11',
        'icon-lg': 'size-10 p-0 max-lg:size-11',
        'icon-xl': "size-12 rounded-lg p-0 [&_svg:not([class*='size-'])]:size-5",
        // shadcn internals only (not in the DS).
        xs: "h-6 gap-1 px-2 type-label-xs [&_svg:not([class*='size-'])]:size-3",
        'icon-xs': "size-6 p-0 [&_svg:not([class*='size-'])]:size-3",
      },
      shape: {
        square: '',
        round: 'rounded-full',
      },
    },
    compoundVariants: [
      // Link has no box: px 0 and the height of its text line.
      { variant: 'link', size: ['sm', 'default', 'lg', 'xl'], className: 'px-0' },
    ],
    defaultVariants: { variant: 'default', size: 'default', shape: 'square' },
  },
)

function Button({
  className,
  variant = 'default',
  size = 'default',
  shape = 'square',
  loading = false,
  asChild = false,
  disabled,
  children,
  ...props
}) {
  const Comp = asChild ? Slot.Root : 'button'
  const isIcon = String(size).startsWith('icon')
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      disabled={asChild ? undefined : disabled || loading}
      className={cn(buttonVariants({ variant, size, shape }), className)}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <Spinner decorative />}
          {loading && isIcon ? null : children}
        </>
      )}
    </Comp>
  )
}

export { Button, buttonVariants }
