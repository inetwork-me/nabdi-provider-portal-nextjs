'use client'

// Portal Rail (file A 7:5420 · RTL 7:4282 / LTR 7:5418; WAVE0 map B2). w-16 (64) p-3 gap-4 bg-sidebar, border-e.
// Header (stacked, py-2 gap-2): Nabdi tile 40×32 · provider logo 32 (opens the Branch switcher) · Expand Icon Button
// ghost sm (`sidebar-left`, mirrored). Groups = DS Rail Items 40×40 (gap 0.5), a Separator between groups (16 above and
// below, FIGMA). No count badges are drawn on the rail: a count moves into the tooltip + aria-label
// («الرعاية المنزلية · 3 بانتظار الإسناد», Shell 9:3376 / 13:8813). Footer: Avatar sm → User menu.
// v1.1 #10 (rail 75:6265 / EN 79:5972, tablet 75:6560 / 79:6161): a module «closing down» (`closingModules`) gets a small
// amber dot at the icon's top end; its tooltip + aria-label = `homeCare.closingTip` (the text names the module).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { RailItem, useEndSide } from '@/components/nabdi/rail-item'
import { BranchSwitcher } from '@/components/portal/branch-switcher'
import { UserMenu } from '@/components/portal/user-menu'
import { NabdiTile, ProviderTile, branchLine, useClosingTip } from '@/components/portal/portal-sidebar'
import { DEMO_BRANCHES, DEMO_PROVIDER, DEMO_USER, isActive, visibleGroups } from '@/components/portal/nav-config'

/** «الرعاية المنزلية · 3 بانتظار الإسناد»: module label + count detail (tooltip and aria-label). */
export function useRailLabel() {
  const t = useTranslations('shell.nav.countDetail')
  return (module, label, count) => (count ? `${label} · ${t(module, { count })}` : label)
}

export function PortalRail({
  counts = {},
  activeHref,
  pathname: pathnameProp,
  hiddenModules = [],
  closingModules = [],
  onExpand,
  expandLabel,
  provider = DEMO_PROVIDER,
  providerLogo,
  branch,
  branches = DEMO_BRANCHES,
  onBranchChange,
  showAllBranches = true,
  user = DEMO_USER,
  onLogout,
  className,
}) {
  const locale = useLocale()
  const t = useTranslations('shell.nav')
  const routePath = usePathname()
  const current = activeHref ?? pathnameProp ?? routePath
  const groups = visibleGroups(hiddenModules)
  const endSide = useEndSide()
  const railLabel = useRailLabel()
  const closingTip = useClosingTip()
  const expand = expandLabel ?? t('expand')
  const providerLabel = `${pick(provider.name, locale)} · ${branchLine(provider, branches, branch, locale)}`

  return (
    <aside
      data-slot="portal-rail"
      className={cn('flex h-full w-16 shrink-0 flex-col items-center gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3', className)}
    >
      <div className="flex flex-col items-center gap-2 py-2">
        <NabdiTile compact />
        <BranchSwitcher
          branches={branches}
          value={branch ?? branches[0]?.id}
          onValueChange={onBranchChange}
          showAll={showAllBranches}
          side={endSide}
          trigger={
            <button
              type="button"
              data-tour="branch-switcher"
              aria-label={providerLabel}
              className="rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50 max-md:p-1.5"
            >
              <ProviderTile logo={providerLogo} />
            </button>
          }
        />
        {onExpand !== null && (
          <SimpleTooltip label={expand} side={endSide}>
            <Button variant="ghost" size="icon-sm" data-shell-toggle aria-label={expand} aria-expanded={false} onClick={onExpand} className="text-muted-foreground">
              <Icon name="sidebar-left" size={16} />
            </Button>
          </SimpleTooltip>
        )}
      </div>

      <nav aria-label={t('main')} data-tour="nav" className="-mx-3 flex min-h-0 flex-1 flex-col items-center gap-4 overflow-y-auto px-3">
        {groups.map((g, gi) => (
          <React.Fragment key={g.key}>
            {gi > 0 && <Separator className="w-10 shrink-0" />}
            <div role="group" aria-label={g.label[locale]} className="flex flex-col items-center gap-0.5">
              {g.items.map((i) => {
                const closing = closingModules.includes(i.module) ? closingTip(i.module) : null
                const item = (
                  <RailItem
                    key={i.module}
                    href={i.href}
                    icon={i.icon}
                    label={closing ?? railLabel(i.module, i.label[locale], counts[i.module])}
                    active={isActive(current, i.href)}
                    data-module={i.module}
                    data-tour={`nav-${i.module}`}
                    data-closing={closing ? true : undefined}
                  />
                )
                if (!closing) return item
                return (
                  <span key={i.module} className="relative inline-flex">
                    {item}
                    <span aria-hidden="true" data-slot="closing-dot" className="pointer-events-none absolute end-1.5 top-1.5 size-2 rounded-full bg-warning ring-2 ring-sidebar" />
                  </span>
                )
              })}
            </div>
          </React.Fragment>
        ))}
      </nav>

      <div className="py-2">
        <UserMenu
          user={user}
          onLogout={onLogout}
          align="end"
          side={endSide}
          trigger={
            <button
              type="button"
              data-tour="user-menu"
              aria-label={`${pick(user.name, locale)} · ${pick(user.role, locale)}`}
              className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:p-1.5"
            >
              <Avatar size="sm">
                <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
              </Avatar>
            </button>
          }
        />
      </div>
    </aside>
  )
}
