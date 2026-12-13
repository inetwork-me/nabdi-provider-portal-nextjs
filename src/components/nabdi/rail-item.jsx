'use client'

// Nabdi Rail Item (DS 27:235): size-10 rounded-md, icon 20 muted. Hover bg-sidebar-accent/60; active bg-sidebar-accent
// (icon sidebar-primary). Always an aria-label + a Tooltip on the logical END side (right in LTR, left in RTL).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

export const railItemClass =
  'relative inline-flex size-10 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-primary max-md:size-11'

/** Tooltip side that points to the logical end. */
export function useEndSide() {
  return useLocale() === 'ar' ? 'left' : 'right'
}

export function RailItem({ icon, label, href, active = false, className, ...props }) {
  const side = useEndSide()
  const shared = {
    'data-slot': 'rail-item',
    'data-active': active,
    'aria-label': label,
    'aria-current': active ? 'page' : undefined,
    className: cn(railItemClass, className),
    ...props,
  }
  const inner = <Icon name={icon} size={20} />
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {href ? (
          <Link href={href} {...shared}>
            {inner}
          </Link>
        ) : (
          <button type="button" {...shared}>
            {inner}
          </button>
        )}
      </TooltipTrigger>
      <TooltipContent side={side}>{label}</TooltipContent>
    </Tooltip>
  )
}
