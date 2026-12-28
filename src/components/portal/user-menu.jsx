'use client'

// User menu (Shell 12:2529 / EN 13:11677): DS Dropdown Menu (w-56) from the header avatar, the sidebar user card and
// the rail avatar. Label = the user's name (Label sm foreground, FIGMA) · My profile (`profile-circle`) · Change password
// (`lock`) · Notification preferences (`notification`) · Help (`message-question`) · Quick tour (`video`) · separator ·
// Log out (destructive, `logout`). Logout lives ONLY here (not in the sidebar). Below md: DS Bottom Sheet menu with 48
// rows.
// «جولة سريعة» (like Nabdi Supply's account menu; user 2026-12-22; quick-tour-menu.jsx): on every page, the flows of the
// page's module the user's role can run — one = an item that starts it; more = a sub-menu (desktop: the page's own tour
// first, ✓ on done ones, «كل الجولات (N)» last) or a second Bottom Sheet (below md). Dashboard = the suggested tours.
// Only inside the app shell.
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
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { DEMO_USER } from '@/components/portal/nav-config'
import { QuickAllToursSheet, QuickTourSheet, useQuickTours } from '@/components/portal/tours/quick-tour-menu'
import { PasswordDialog, ProfileDialog } from '@/components/portal/account/account-dialogs'

/**
 * Default targets: profile / password → their own dialogs (account-dialogs.jsx; 2026-12-28 — they opened Settings ›
 * Users, which bounced every role but admin), notification preferences → Settings › Notifications, help → /help.
 * onSelect(key) replaces this when given (DS showcase).
 */
const TARGETS = {
  notificationPrefs: '/settings/notifications',
  help: '/help',
}

export function UserMenu({ trigger, user = DEMO_USER, onLogout, onSelect, align = 'end', side }) {
  const t = useTranslations('shell.user')
  const locale = useLocale()
  const router = useRouter()
  const desktop = useMediaQuery('(min-width: 768px)')
  const [dialog, setDialog] = React.useState(null) // 'profile' | 'password'
  // Dialogs open after the menu has closed (its focus return must not fight the dialog's).
  const go = (key) => () => (onSelect ? onSelect(key) : TARGETS[key] ? router.push(TARGETS[key]) : window.setTimeout(() => setDialog(key), 0))
  const quick = useQuickTours()
  const [tourSheet, setTourSheet] = React.useState(false)
  // Started after the menu has closed (its focus return must not land on top of the tour's first step).
  const later = (fn) => () => window.setTimeout(fn, 0)
  const quickItem =
    quick.rows.length === 1
      ? { key: 'quickTour', icon: 'video', label: t('quickTour'), disabled: quick.pending, onSelect: later(() => quick.start(quick.rows[0].key)) }
      : quick.rows.length > 1
        ? { key: 'quickTour', icon: 'video', label: t('quickTour'), sub: true, onSelect: later(() => setTourSheet(true)) }
        : null
  const items = [
    { key: 'profile', icon: 'profile-circle', label: t('profile'), onSelect: go('profile') },
    { key: 'password', icon: 'lock', label: t('password'), onSelect: go('password') },
    { key: 'notificationPrefs', icon: 'notification', label: t('notificationPrefs'), onSelect: go('notificationPrefs') },
    { key: 'help', icon: 'message-question', label: t('help'), onSelect: go('help') },
    ...(quickItem ? [quickItem] : []),
    { key: 'logout', icon: 'logout', label: t('logout'), variant: 'destructive', separatorBefore: true, onSelect: onLogout },
  ]
  const name = pick(user.name, locale)

  if (!desktop) {
    return (
      <>
        <ResponsiveMenu mode="mobile" title={name} trigger={trigger} items={items} />
        {quick.rows.length > 1 && <QuickTourSheet open={tourSheet} onOpenChange={setTourSheet} quick={quick} />}
        <QuickAllToursSheet quick={quick} />
        <ProfileDialog user={user} open={dialog === 'profile'} onOpenChange={(o) => !o && setDialog(null)} onChangePassword={() => window.setTimeout(() => setDialog('password'), 0)} />
        <PasswordDialog open={dialog === 'password'} onOpenChange={(o) => !o && setDialog(null)} />
      </>
    )
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent align={align} side={side} className="w-56">
          <DropdownMenuLabel className="type-label-sm text-foreground">{name}</DropdownMenuLabel>
          {items.map((it) => (
            <React.Fragment key={it.key}>
              {it.separatorBefore && <DropdownMenuSeparator />}
              {it.sub ? (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger data-tour={`user-menu-${it.key}`}>
                    <Icon name={it.icon} size={16} />
                    {it.label}
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="max-h-[min(70vh,560px)] w-80 overflow-y-auto" data-slot="quick-tour-menu">
                    {quick.groups.map((g, gi) => (
                      <React.Fragment key={g.key}>
                        {gi > 0 && <DropdownMenuSeparator />}
                        {g.heading && (
                          <DropdownMenuLabel data-quick-group={g.key} className="type-caption text-muted-foreground">
                            {g.heading}
                          </DropdownMenuLabel>
                        )}
                        {g.rows.map((r) => (
                          <DropdownMenuItem key={r.key} data-quick-tour={r.key} disabled={quick.pending} onSelect={later(() => quick.start(r.key))}>
                            <Icon name={r.done ? 'tick-circle' : 'video'} size={16} className={r.done ? 'text-success' : undefined} />
                            <span className="min-w-0 flex-1">{r.title}</span>
                          </DropdownMenuItem>
                        ))}
                      </React.Fragment>
                    ))}
                    {quick.all.card && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem data-quick-tour="all" onSelect={later(() => quick.all.setOpen(true))}>
                          <Icon name="element-3" size={16} />
                          {quick.all.label}
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              ) : (
                <DropdownMenuItem variant={it.variant} disabled={it.disabled} onSelect={it.onSelect} data-tour={`user-menu-${it.key}`}>
                  <Icon name={it.icon} size={16} />
                  {it.label}
                </DropdownMenuItem>
              )}
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <QuickAllToursSheet quick={quick} />
      <ProfileDialog user={user} open={dialog === 'profile'} onOpenChange={(o) => !o && setDialog(null)} onChangePassword={() => window.setTimeout(() => setDialog('password'), 0)} />
      <PasswordDialog open={dialog === 'password'} onOpenChange={(o) => !o && setDialog(null)} />
    </>
  )
}
