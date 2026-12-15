'use client'

// User menu (Shell 12:2529 / EN 13:11677): DS Dropdown Menu (w-56) from the header avatar, the sidebar user card and
// the rail avatar. Label = the user's name (Label sm foreground, FIGMA) · My profile (`profile-circle`) · Change password
// (`lock`) · Notification preferences (`notification`) · Help (`message-question`) · Quick tour (`video`, tours v2: the
// page's guided tour; only inside the app shell) · separator · Log out (destructive, `logout`). Logout lives ONLY here
// (not in the sidebar). Below md: DS Bottom Sheet menu with 48 rows.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { useMediaQuery } from '@/hooks/use-media-query'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_USER } from '@/components/portal/nav-config'
import { useQuickTourItem } from '@/components/portal/tours/entry-points'

/**
 * Default targets (Wave 1 may override with onSelect): profile / password → Settings › Users (no own screen is drawn),
 * notification preferences → Settings › Notifications, help → /help. onSelect(key) replaces the routing when given.
 */
const TARGETS = {
  profile: '/settings/users',
  password: '/settings/users',
  notificationPrefs: '/settings/notifications',
  help: '/help',
}

export function UserMenu({ trigger, user = DEMO_USER, onLogout, onSelect, align = 'end', side }) {
  const t = useTranslations('shell.user')
  const locale = useLocale()
  const router = useRouter()
  const desktop = useMediaQuery('(min-width: 768px)')
  const go = (key) => () => (onSelect ? onSelect(key) : router.push(TARGETS[key]))
  const quickTour = useQuickTourItem()
  const items = [
    { key: 'profile', icon: 'profile-circle', label: t('profile'), onSelect: go('profile') },
    { key: 'password', icon: 'lock', label: t('password'), onSelect: go('password') },
    { key: 'notificationPrefs', icon: 'notification', label: t('notificationPrefs'), onSelect: go('notificationPrefs') },
    { key: 'help', icon: 'message-question', label: t('help'), onSelect: go('help') },
    ...(quickTour ? [quickTour] : []),
    { key: 'logout', icon: 'logout', label: t('logout'), variant: 'destructive', separatorBefore: true, onSelect: onLogout },
  ]
  const name = pick(user.name, locale)

  if (!desktop) return <ResponsiveMenu mode="mobile" title={name} trigger={trigger} items={items} />

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-56">
        <DropdownMenuLabel className="type-label-sm text-foreground">{name}</DropdownMenuLabel>
        {items.map((it) => (
          <React.Fragment key={it.key}>
            {it.separatorBefore && <DropdownMenuSeparator />}
            <DropdownMenuItem variant={it.variant} disabled={it.disabled} onSelect={it.onSelect}>
              <Icon name={it.icon} size={16} />
              {it.label}
            </DropdownMenuItem>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
