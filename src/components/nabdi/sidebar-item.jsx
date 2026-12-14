// Nabdi Sidebar Item (DS 27:225): h-10 px-3 gap-3 rounded-md. Icon 20 muted; label Body sm sidebar-foreground.
// Hover bg-sidebar-accent/60. Active: bg-sidebar-accent, label Label sm sidebar-accent-foreground, icon sidebar-primary.
// Count = Badge primary soft at the logical end. Renders the next-intl <Link> when `href` is given, else a button.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Badge } from '@/components/ui/badge'

export const sidebarItemClass =
  'group/sidebar-item flex h-10 w-full min-w-0 items-center gap-3 rounded-md px-3 text-start outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 data-[active=true]:bg-sidebar-accent max-lg:h-11'

export function SidebarItem({ icon, label, href, active = false, count, className, ...props }) {
  const content = (
    <>
      {icon && (
        <Icon
          name={icon}
          size={20}
          className={cn('text-muted-foreground', active && 'text-sidebar-primary')}
        />
      )}
      <span
        className={cn(
          'min-w-0 flex-1 truncate',
          active ? 'type-label-sm text-sidebar-accent-foreground' : 'type-body-sm text-sidebar-foreground',
        )}
      >
        {label}
      </span>
      {count != null && count !== 0 && (
        <Badge variant="primary" tone="soft" className="ms-auto shrink-0 tabular-nums">
          {count}
        </Badge>
      )}
    </>
  )
  const shared = {
    'data-slot': 'sidebar-item',
    'data-active': active,
    'aria-current': active ? 'page' : undefined,
    className: cn(sidebarItemClass, className),
    ...props,
  }
  if (href) {
    return (
      <Link href={href} {...shared}>
        {content}
      </Link>
    )
  }
  return (
    <button type="button" {...shared}>
      {content}
    </button>
  )
}
