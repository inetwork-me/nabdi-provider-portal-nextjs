'use client'

import * as React from 'react'
import { Select as SelectPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { controlVariants } from '@/components/ui/input'

/**
 * Select (Figma 10:125 trigger) + Select Content (17:446) + Menu Item (17:232).
 * Trigger = Input box, value + arrow-down-2 16 muted at the end (arrow-up-2 when open; open = focus look).
 * Content: popper, same width as the trigger, rounded-md p-1 bg-popover border shadow-md.
 * Item: h-8 px-2 rounded-sm Body sm; highlighted bg-accent; selected → check at the end.
 * Never a native <select>.
 */
function Select(props) {
  return <SelectPrimitive.Root data-slot="select" {...props} />
}

function SelectGroup(props) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />
}

function SelectValue(props) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />
}

function SelectTrigger({ className, size = 'default', children, ...props }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        controlVariants({ size }),
        'group/select justify-between whitespace-nowrap text-start',
        'data-[placeholder]:text-muted-foreground data-[state=open]:border-ring',
        'disabled:bg-muted *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-2',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <span className="flex text-muted-foreground">
          <Icon name="arrow-down-2" className="group-data-[state=open]/select:hidden" />
          <Icon name="arrow-up-2" className="hidden group-data-[state=open]/select:block" />
        </span>
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({ className, children, position = 'popper', align = 'start', sideOffset = 4, ...props }) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        className={cn(
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border border-border bg-popover text-popover-foreground shadow-md',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95',
          'data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2',
          position === 'popper' && 'w-(--radix-select-trigger-width)',
          className,
        )}
        position={position}
        align={align}
        sideOffset={position === 'popper' ? sideOffset : undefined}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn('p-1', position === 'popper' && 'w-full min-w-(--radix-select-trigger-width) scroll-my-1')}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

/** Static Select Content for the showcase / docs (same look, no portal). */
function SelectContentStatic({ className, ...props }) {
  return (
    <div
      role="listbox"
      data-slot="select-content"
      className={cn('flex flex-col rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md', className)}
      {...props}
    />
  )
}

function SelectLabel({ className, ...props }) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn('px-2 py-1.5 type-caption text-muted-foreground', className)}
      {...props}
    />
  )
}

const itemClasses = [
  'relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-sm px-2 py-1.5 type-body-sm text-popover-foreground outline-hidden select-none',
  'focus:bg-accent focus:text-accent-foreground data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground',
  'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
  "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
]

function SelectItem({ className, children, ...props }) {
  return (
    <SelectPrimitive.Item data-slot="select-item" className={cn(itemClasses, className)} {...props}>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span data-slot="select-item-indicator" className="ms-auto flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Icon name="nabdi-check" />
        </SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  )
}

/** Static Menu Item for the showcase (states via props). */
function SelectItemStatic({ className, children, selected, highlighted, ...props }) {
  return (
    <div
      role="option"
      aria-selected={!!selected}
      data-highlighted={highlighted ? '' : undefined}
      className={cn(itemClasses, className)}
      {...props}
    >
      <span>{children}</span>
      <span className="ms-auto flex size-4 items-center justify-center">{selected && <Icon name="nabdi-check" />}</span>
    </div>
  )
}

function SelectSeparator({ className, ...props }) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn('pointer-events-none -mx-1 my-1 h-px bg-border', className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({ className, ...props }) {
  return (
    <SelectPrimitive.ScrollUpButton
      data-slot="select-scroll-up-button"
      className={cn('flex cursor-default items-center justify-center py-1 text-muted-foreground', className)}
      {...props}
    >
      <Icon name="arrow-up-2" />
    </SelectPrimitive.ScrollUpButton>
  )
}

function SelectScrollDownButton({ className, ...props }) {
  return (
    <SelectPrimitive.ScrollDownButton
      data-slot="select-scroll-down-button"
      className={cn('flex cursor-default items-center justify-center py-1 text-muted-foreground', className)}
      {...props}
    >
      <Icon name="arrow-down-2" />
    </SelectPrimitive.ScrollDownButton>
  )
}

export {
  Select,
  SelectContent,
  SelectContentStatic,
  SelectGroup,
  SelectItem,
  SelectItemStatic,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
