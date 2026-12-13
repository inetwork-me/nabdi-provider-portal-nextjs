'use client'

import * as React from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { controlVariants } from '@/components/ui/input'

/**
 * Input Group (Figma 10:84): the Input box with addons (icon, prefix, suffix, Kbd, button) inside, gap 8.
 * Types built on it: Search, Phone, Currency, Password, Coupon (src/components/nabdi/*).
 * Focus / invalid / disabled come from the inner control (Figma has no State property here; code adds them).
 */
function InputGroup({ className, size = 'default', ...props }) {
  return (
    <div
      data-slot="input-group"
      data-size={size}
      role="group"
      className={cn(
        controlVariants({ size }),
        'group/input-group relative has-[>textarea]:h-auto has-[>textarea]:items-stretch',
        'has-[>[data-align=block-start]]:h-auto has-[>[data-align=block-start]]:flex-col has-[>[data-align=block-end]]:h-auto has-[>[data-align=block-end]]:flex-col',
        // Focus, invalid and disabled from the control inside.
        'has-[[data-slot=input-group-control]:focus-visible]:border-ring has-[[data-slot=input-group-control]:focus-visible]:ring-[3px] has-[[data-slot=input-group-control]:focus-visible]:ring-ring/50',
        'has-[[data-slot=input-group-control][aria-invalid=true]]:border-destructive has-[[data-slot=input-group-control][aria-invalid=true]]:ring-[3px] has-[[data-slot=input-group-control][aria-invalid=true]]:ring-destructive/25',
        'has-[[data-slot=input-group-control]:disabled]:bg-muted has-[[data-slot=input-group-control]:disabled]:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

const inputGroupAddonVariants = cva(
  "flex h-auto shrink-0 cursor-text items-center justify-center gap-2 text-muted-foreground select-none [&>svg:not([class*='size-'])]:size-4 group-data-[size=xl]/input-group:[&>svg:not([class*='size-'])]:size-5",
  {
    variants: {
      align: {
        'inline-start': 'order-first',
        'inline-end': 'order-last',
        'block-start': 'order-first w-full justify-start pt-2',
        'block-end': 'order-last w-full justify-start pb-2',
      },
    },
    defaultVariants: { align: 'inline-start' },
  },
)

function InputGroupAddon({ className, align = 'inline-start', onClick, ...props }) {
  return (
    <div
      role="group"
      data-slot="input-group-addon"
      data-align={align}
      className={cn(inputGroupAddonVariants({ align }), className)}
      onClick={(e) => {
        onClick?.(e)
        if (e.target.closest('button')) return
        e.currentTarget.parentElement?.querySelector('input, textarea')?.focus()
      }}
      {...props}
    />
  )
}

const inputGroupButtonVariants = cva('shadow-none', {
  variants: {
    size: {
      xs: 'h-6 gap-1 rounded-sm px-2 type-label-xs',
      sm: 'h-7 gap-1.5 rounded-sm px-2.5',
      'icon-xs': 'size-6 rounded-sm p-0',
      'icon-sm': 'size-7 rounded-sm p-0',
    },
  },
  defaultVariants: { size: 'xs' },
})

function InputGroupButton({ className, type = 'button', variant = 'ghost', size = 'xs', ...props }) {
  return (
    <Button
      type={type}
      data-size={size}
      variant={variant}
      className={cn(inputGroupButtonVariants({ size }), className)}
      {...props}
    />
  )
}

function InputGroupText({ className, ...props }) {
  return (
    <span
      data-slot="input-group-text"
      className={cn(
        "flex items-center gap-2 text-muted-foreground [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
        className,
      )}
      {...props}
    />
  )
}

/** The 1×20 bg-border divider used by Phone and Currency. */
function InputGroupDivider({ className, ...props }) {
  return <span aria-hidden="true" data-slot="input-group-divider" className={cn('h-5 w-px shrink-0 bg-border', className)} {...props} />
}

function InputGroupInput({ className, ...props }) {
  return (
    <input
      data-slot="input-group-control"
      className={cn(
        'h-full min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  )
}

function InputGroupTextarea({ className, ...props }) {
  return (
    <textarea
      data-slot="input-group-control"
      className={cn(
        'field-sizing-content min-h-16 flex-1 resize-none bg-transparent py-2 text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  )
}

export {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupText,
  InputGroupDivider,
  InputGroupInput,
  InputGroupTextarea,
}
