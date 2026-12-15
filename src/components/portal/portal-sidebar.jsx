'use client'

// Portal Sidebar (file A "Components · local" 7:5419 · RTL 7:3779 / LTR 7:4916; WAVE0 map B1).
// w-64 (256) p-3 gap-4 bg-sidebar, 1 px sidebar-border on the inner edge (border-e), full height.
// Header (px-1 py-2 gap-2): Nabdi tile 44×32 · provider block (logo tile 32 + name Label sm, max 2 lines + branch Caption)
// = ONE button that opens the Branch switcher · Collapse Icon Button ghost sm (`sidebar-left`, mirrored in RTL).
// Groups (gap 0.5; 16 between groups): label p-2 Label xs muted (FIGMA) + DS Sidebar Items; counts = Badge primary,
// soft — SOLID on the active item (FIGMA). Spacer → user card (p-2 gap-2.5 rounded-md border): Avatar sm initials +
// name/role + `more`; the whole card opens the User menu (Logout lives there).
// v1.1 #10 (Shell 75:5993 / EN 79:5734): a module «closing down» for the scope (`closingModules`) hides its count and
// shows Badge Warning Soft «مقفلة» / "Closing" in the count slot; the item's tooltip (above, as drawn) = `homeCare.closingTip`.
import * as React from 'react'
import Image from 'next/image'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link, usePathname } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { sidebarItemClass } from '@/components/nabdi/sidebar-item'
import { useEndSide } from '@/components/nabdi/rail-item'
import { BranchSwitcher } from '@/components/portal/branch-switcher'
import { UserMenu } from '@/components/portal/user-menu'
import { DEMO_BRANCHES, DEMO_PROVIDER, DEMO_USER, isActive, visibleGroups } from '@/components/portal/nav-config'
import { withBase } from '@/lib/demo'

/** Nabdi tile: bg-primary + the white logo (Nabdi owns the system; always the first tile). compact = rail 40×32. */
export function NabdiTile({ className, compact = false }) {
  const t = useTranslations('shell.nav')
  return (
    <span className={cn('inline-flex h-8 shrink-0 items-center justify-center rounded-md bg-primary', compact ? 'w-10' : 'w-11', className)}>
      <Image src={withBase('/brand/nabdi-logo-mark-on-dark.svg')} alt={t('nabdi')} width={compact ? 32 : 34} height={compact ? 13 : 14} unoptimized />
    </span>
  )
}

/** Provider logo tile 32: primary-soft + `hospital` 20. Pass `logo` (an element) for the real provider logo. */
export function ProviderTile({ logo, className }) {
  return (
    <span className={cn('inline-flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-primary-soft text-primary', className)}>
      {logo ?? <Icon name="hospital" size={20} />}
    </span>
  )
}

/** The branch the header shows: the picked branch, else the provider's default line. */
export function branchLine(provider, branches, branchId, locale) {
  const b = branchId && branches?.find((x) => x.id === branchId)
  return pick(b ? (b.short ?? b.name) : provider.branch, locale)
}

/** Sidebar Item with the portal count rule (solid badge when active). Same box as the DS Sidebar Item. */
function PortalNavItem({ item, label, count, active, closing }) {
  const tn = useTranslations('shell.nav')
  const link = (
    <Link
      href={item.href}
      data-slot="sidebar-item"
      data-module={item.module}
      data-tour={`nav-${item.module}`}
      data-active={active}
      aria-current={active ? 'page' : undefined}
      className={sidebarItemClass}
    >
      <Icon name={item.icon} size={20} className={active ? 'text-sidebar-primary' : 'text-muted-foreground'} />
      <span className={cn('min-w-0 flex-1 truncate', active ? 'type-label-sm text-sidebar-accent-foreground' : 'type-body-sm text-sidebar-foreground')}>
        {label}
      </span>
      {closing ? (
        <Badge variant="warning" tone="soft" className="ms-auto shrink-0">
          {tn('closing')}
        </Badge>
      ) : (
        count != null &&
        count !== 0 && (
          <Badge variant="primary" tone={active ? 'solid' : 'soft'} className="ms-auto shrink-0 tabular-nums">
            {count}
          </Badge>
        )
      )}
    </Link>
  )
  if (!closing) return link
  return (
    <SimpleTooltip label={closing}>
      {link}
    </SimpleTooltip>
  )
}

/** v1.1 #10: tooltip text of a closing module (`<ns>.closingTip`); only Home care can close down today. */
export function useClosingTip() {
  const t = useTranslations()
  return (module) => (module === 'home-care' ? t('homeCare.closingTip') : null)
}

export function PortalSidebar({
  counts = {},
  activeHref,
  pathname: pathnameProp,
  hiddenModules = [],
  closingModules = [],
  onCollapse,
  collapseLabel,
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
  const collapse = collapseLabel ?? t('collapse')
  const closingTip = useClosingTip()

  return (
    <aside
      data-slot="portal-sidebar"
      className={cn('flex h-full w-64 shrink-0 flex-col gap-4 overflow-hidden border-e border-sidebar-border bg-sidebar p-3 text-sidebar-foreground', className)}
    >
      <div className="flex items-center gap-2 px-1 py-2">
        <NabdiTile />
        <BranchSwitcher
          branches={branches}
          value={branch ?? branches[0]?.id}
          onValueChange={onBranchChange}
          showAll={showAllBranches}
          trigger={
            <button
              type="button"
              data-tour="branch-switcher"
              className="-my-1 flex min-w-0 flex-1 items-center gap-2 rounded-md py-1 text-start outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
            >
              <ProviderTile logo={providerLogo} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="line-clamp-2 type-label-sm text-foreground">{pick(provider.name, locale)}</span>
                <span className="truncate type-caption text-muted-foreground">{branchLine(provider, branches, branch, locale)}</span>
              </span>
            </button>
          }
        />
        {onCollapse !== null && (
          <SimpleTooltip label={collapse} side={endSide}>
            <Button variant="ghost" size="icon-sm" data-shell-toggle aria-label={collapse} aria-expanded onClick={onCollapse} className="text-muted-foreground">
              <Icon name="sidebar-left" size={16} />
            </Button>
          </SimpleTooltip>
        )}
      </div>

      <nav aria-label={t('main')} data-tour="nav" className="-mx-3 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3">
        {groups.map((g) => (
          <div key={g.key} role="group" aria-labelledby={`portal-nav-${g.key}`} className="flex flex-col gap-0.5">
            <div id={`portal-nav-${g.key}`} className="p-2 type-label-xs text-muted-foreground">
              {g.label[locale]}
            </div>
            {g.items.map((i) => (
              <PortalNavItem
                key={i.module}
                item={i}
                label={i.label[locale]}
                count={counts[i.module]}
                active={isActive(current, i.href)}
                closing={closingModules.includes(i.module) ? closingTip(i.module) : null}
              />
            ))}
          </div>
        ))}
      </nav>

      <UserMenu
        user={user}
        onLogout={onLogout}
        align="start"
        side="top"
        trigger={
          <button
            type="button"
            data-tour="user-menu"
            className="flex w-full items-center gap-2.5 rounded-md border border-sidebar-border p-2 text-start outline-none transition-colors hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
          >
            <Avatar size="sm">
              <AvatarFallback>{pick(user.initials, locale)}</AvatarFallback>
            </Avatar>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate type-label-sm text-foreground">{pick(user.name, locale)}</span>
              <span className="truncate type-caption text-muted-foreground">{pick(user.role, locale)}</span>
            </span>
            <Icon name="more" size={16} className="shrink-0 text-muted-foreground" />
          </button>
        }
      />
    </aside>
  )
}
