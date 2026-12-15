'use client'

// Portal Header (file A 8:1267 · RTL Accepting 8:1022 / Paused 8:1094 · LTR 8:1194 / 8:1266; WAVE0 map B3).
// = DS Dashboard Header (h-16 px-6 gap-3 bg-card border-b) with, start → end: Breadcrumb · spacer · Bookings status
// pill · Search («دوّر على مريض، حجز أو فاتورة», hidden below 1024) · Language Switch · Notifications · Avatar (User
// menu). No sidebar toggle (the sidebar owns collapse), no divider. Crumbs default from the route (nav-config).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { DashboardHeader } from '@/components/nabdi/dashboard-header'
import { BookingsStatus, BOOKINGS_STATUS } from '@/components/portal/bookings-status'
import { UserMenu } from '@/components/portal/user-menu'
import { DEMO_USER } from '@/components/portal/nav-config'

/**
 * status: 'accepting' | 'paused'. onStatusChange(next, { until, resumeAt }).
 * crumbs: [{ label, href }] (last = the page name). hourAt / tomorrowAt: Pause dialog times.
 * statusDisabledReason: the user can't pause (role) — pill shown, Switch disabled + this tooltip.
 */
export function PortalHeader({
  status = BOOKINGS_STATUS.accepting,
  onStatusChange,
  hourAt,
  tomorrowAt,
  statusDisabledReason,
  crumbs,
  unread = true,
  user = DEMO_USER,
  onLogout,
  sticky = true,
  className,
}) {
  const locale = useLocale()
  const t = useTranslations('shell')
  return (
    <DashboardHeader
      crumbs={crumbs}
      unread={unread}
      user={user}
      sticky={sticky}
      className={className}
      searchPlaceholder={t('header.search')}
      statusSlot={<BookingsStatus status={status} onStatusChange={onStatusChange} hourAt={hourAt} tomorrowAt={tomorrowAt} disabledReason={statusDisabledReason} />}
      accountMenu={
        <UserMenu
          user={user}
          onLogout={onLogout}
          trigger={
            <button
              type="button"
              data-tour="user-menu"
              aria-label={`${t('user.menu')} · ${pick(user.name, locale)}`}
              className="shrink-0 rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:p-1.5"
            >
              <Avatar size="sm">
                <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
              </Avatar>
            </button>
          }
        />
      }
    />
  )
}
