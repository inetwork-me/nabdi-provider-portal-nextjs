'use client'

import * as React from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { SimpleTooltip } from '@/components/ui/tooltip'

/**
 * Nabdi Tabs (Figma 12:237 Tabs + 12:110 Tab Trigger).
 * variant on <TabsList>: "segmented" (default, glass track: page tabs) · "pill" (filter pills) · "underline" (module tabs).
 * size: "default" | "lg". Max 4 triggers per list (DS rule: Show tab 3/4) — merge extra filters into pills.
 * <TabsTrigger icon="box" count={12}> adds an optional icon and a count chip.
 * <TabsTrigger disabledReason="…"> = Disabled look (50 %, muted) but still focusable (Tab key) with the reason in a
 * Tooltip (role-only options, e.g. «هذي لمدير النظام بس»). It is aria-disabled and never activates; arrows skip it.
 * Rows of tabs sit at the logical start (right in Arabic) under the Page Header.
 */
const TabsCtx = React.createContext({ variant: 'segmented', size: 'default' })

function Tabs({ className, orientation = 'horizontal', ...props }) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn('flex min-w-0 max-w-full flex-col gap-4', className)}
      {...props}
    />
  )
}

const listBase = {
  segmented:
    'inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-white/80 [scrollbar-width:none] bg-white/55 p-[3px] shadow-[0_2px_10px_rgb(46_29_82/0.08)] backdrop-blur-md',
  pill: 'flex w-fit flex-wrap items-center gap-2',
  underline: 'flex w-full items-end gap-4 overflow-x-auto border-b border-border [scrollbar-width:none]',
}

function TabsList({ className, variant = 'segmented', size = 'default', ...props }) {
  const ctx = React.useMemo(() => ({ variant, size }), [variant, size])
  return (
    <TabsCtx.Provider value={ctx}>
      <TabsPrimitive.List
        data-slot="tabs-list"
        data-variant={variant}
        data-size={size}
        className={cn(listBase[variant], className)}
        {...props}
      />
    </TabsCtx.Provider>
  )
}

const triggerBase =
  'group/trigger relative inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap outline-none transition-[color,background-color,border-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 disabled:text-muted-foreground ' +
  // 44px touch target below lg (the 768 frame too, brief §7.9) without changing the drawn size
  'max-lg:after:absolute max-lg:after:inset-x-0 max-lg:after:top-1/2 max-lg:after:h-11 max-lg:after:-translate-y-1/2'

const ACTIVE_GLASS = 'data-[state=active]:border-white/90 data-[state=active]:bg-white/92 data-[state=active]:text-primary data-[state=active]:shadow-sm'
const ACTIVE_PILL = 'data-[state=active]:border-primary data-[state=active]:bg-primary data-[state=active]:text-primary-foreground'
const ACTIVE_LINE = 'data-[state=active]:border-primary data-[state=active]:text-primary'

const triggerVariant = {
  segmented: {
    default: `h-[29px] px-3 py-1 rounded-md border border-transparent type-label-sm text-foreground hover:text-primary ${ACTIVE_GLASS}`,
    lg: `h-[38px] px-5 py-2 rounded-md border border-transparent type-label text-foreground hover:text-primary ${ACTIVE_GLASS}`,
  },
  pill: {
    default: `h-[34px] px-3.5 py-1.5 rounded-full border border-border bg-card type-label-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground ${ACTIVE_PILL}`,
    lg: `h-11 px-5 py-2 rounded-full border border-border bg-card type-label text-muted-foreground hover:bg-accent hover:text-accent-foreground ${ACTIVE_PILL}`,
  },
  underline: {
    default: `-mb-px h-10 px-1 rounded-none border-b-2 border-transparent type-label-sm text-muted-foreground hover:text-foreground ${ACTIVE_LINE}`,
    lg: `-mb-px h-12 px-2 rounded-none border-b-2 border-transparent type-label text-muted-foreground hover:text-foreground ${ACTIVE_LINE}`,
  },
}

function TabsTrigger({ className, icon, count, children, disabledReason, ...props }) {
  const { variant, size } = React.useContext(TabsCtx)
  if (disabledReason) {
    const { value, id, 'aria-label': ariaLabel, ...rest } = props
    delete rest.disabled // must stay focusable for the tooltip
    return (
      <SimpleTooltip label={disabledReason}>
        <button
          type="button"
          role="tab"
          id={id}
          aria-label={ariaLabel}
          aria-selected="false"
          aria-disabled="true"
          data-slot="tabs-trigger"
          data-state="inactive"
          data-disabled=""
          data-value={value}
          onClick={(e) => e.preventDefault()}
          className={cn(
            triggerBase,
            triggerVariant[variant][size],
            'cursor-not-allowed opacity-50 text-muted-foreground hover:text-muted-foreground',
            className,
          )}
          {...rest}
        >
          {icon && <Icon name={icon} size={size === 'lg' ? 20 : 16} />}
          {children}
        </button>
      </SimpleTooltip>
    )
  }
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(triggerBase, triggerVariant[variant][size], className)}
      {...props}
    >
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 16} />}
      {children}
      {count != null && (
        <span
          className={cn(
            'inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-muted px-1.5 type-label-xs tabular-nums text-muted-foreground',
            variant === 'pill'
              ? 'group-data-[state=active]/trigger:bg-primary-foreground/20 group-data-[state=active]/trigger:text-primary-foreground'
              : 'group-data-[state=active]/trigger:bg-primary-soft group-data-[state=active]/trigger:text-primary',
          )}
        >
          {count}
        </span>
      )}
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({ className, ...props }) {
  return <TabsPrimitive.Content data-slot="tabs-content" className={cn('flex-1 outline-none', className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
