'use client'

// The real portal shell (brief §5d; WAVE1_MAP §1 + §6; Shell 9:54 · 9:2808 · 9:3815 · 9:4225 / EN 13:7524…).
//   ≥1024: Portal Sidebar (256) on the logical start; its collapse button swaps to the Portal Rail (64) and back.
//          The choice is remembered per user (POST /api/actions/shell/sidebar, optimistic).
//   <1024: the Rail (Figma tablet 9:3815: rail + main, no header hamburger); its expand button opens the full Sidebar
//          as an overlay = DS Sheet from the logical start over the scrim (scrim / Esc / collapse / a nav link close it,
//          focus goes back to the expand button).
//   Header: crumbs from the page (<PageCrumbs>) or the route fallback · Bookings status (admins only, else disabled +
//   tooltip) → Pause dialog → bookings-status action · language · bell → /notifications · avatar → User menu.
//   Paused banner = first child of the content while the current branch is paused.
//   Branch switcher → branch action, then router.refresh() (sub-line, counts and data scope come back from the server);
//   on a record page it opens the record's list first (listPathOf), as the record may not be in the new branch.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { markManualSwitch } from '@/lib/client/branch-intent'
import { listPathOf } from '@/components/portal/pages/routes'
import { addDays } from '@/lib/dates'
import { notify } from '@/components/nabdi/notify'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { PortalSidebar } from '@/components/portal/portal-sidebar'
import { PortalRail } from '@/components/portal/portal-rail'
import { PortalHeader } from '@/components/portal/portal-header'
import { PausedBanner } from '@/components/portal/paused-banner'
import { BOOKINGS_STATUS, useBookingsStatusActions } from '@/components/portal/bookings-status'
import { PAUSE_UNTIL } from '@/components/portal/pause-dialog'
import { ALL_BRANCHES } from '@/components/portal/branch-switcher'
import { useNavCountsHidden, usePageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { setAccessOverrides } from '@/lib/domain/roles'

const DESKTOP = '(min-width: 1024px)'
/** Pause dialog option → the action's `until`. */
const UNTIL = { [PAUSE_UNTIL.manual]: 'resume', [PAUSE_UNTIL.hour]: 'hour', [PAUSE_UNTIL.endOfDay]: 'day' }

/**
 * Optimistic value over a server prop: shows `value` until the server prop moves (refresh landed) or it is reset.
 * No effect needed: a pending value only applies while the prop is still the one it was set against.
 */
function useOptimisticProp(serverValue) {
  const [pending, setPending] = React.useState(null)
  const value = pending && pending.from === serverValue ? pending.value : serverValue
  const set = React.useCallback((v) => setPending(v === null ? null : { from: serverValue, value: v }), [serverValue])
  return [value, set]
}

/** Pause dialog times from the store's "now": now + 1 h, and tomorrow 8:00 AM Riyadh (branch opening time). */
function pauseTimes(now) {
  if (!now) return {}
  const hourAt = new Date(Date.parse(now) + 3600_000).toISOString()
  const tomorrowAt = `${addDays(now.slice(0, 10), 1)}T08:00:00+03:00`
  return { hourAt, tomorrowAt }
}

export function AppShell({ shell, children }) {
  // Wave 6 Q4: the saved permissions matrix (overrides over roles.js) for every client access() / can() below the shell.
  setAccessOverrides(shell.accessOverrides ?? null)
  const t = useTranslations('shell')
  const tc = useTranslations('common')
  const router = useRouter()
  const pageCrumbs = usePageCrumbs()
  const countsHidden = useNavCountsHidden() // Dashboard Empty: no sidebar counters (design log)
  const expandRef = React.useRef(null)
  const rootRef = React.useRef(null) // scope DOM lookups: Next keeps earlier routes mounted but hidden (<Activity>)

  const errorToast = React.useCallback(
    (e) => {
      const key = `errors.${e?.code}`
      notify.error(tc.has(key) ? tc(key) : tc('errors.server'))
    },
    [tc],
  )

  /* ---------- sidebar ⇄ rail (≥1024), overlay (<1024) ---------- */
  const [collapsed, setCollapsed] = React.useState(shell.sidebarCollapsed)
  const [overlay, setOverlay] = React.useState(false)
  // Any route change (nav link, «إدارة الفروع» via router.push) closes the overlay.
  const pathname = usePathname()
  const [overlayPath, setOverlayPath] = React.useState(pathname)
  if (pathname !== overlayPath) {
    setOverlayPath(pathname)
    setOverlay(false)
  }

  const focusIn = (selector) => requestAnimationFrame(() => rootRef.current?.querySelector(selector)?.focus())
  const persistCollapsed = (next) => {
    setCollapsed(next)
    // The pressed button unmounts: move focus to its twin (expand ⇄ collapse).
    focusIn(next ? '[data-shell-nav] [data-slot="portal-rail"] [data-shell-toggle]' : '[data-shell-nav] [data-slot="portal-sidebar"] [data-shell-toggle]')
    postAction('/api/actions/shell/sidebar', { collapsed: next }).catch((e) => {
      setCollapsed(!next)
      errorToast(e)
    })
  }
  const onExpand = (e) => {
    if (window.matchMedia(DESKTOP).matches) return persistCollapsed(false)
    expandRef.current = e?.currentTarget ?? document.activeElement
    setOverlay(true)
  }
  // A nav link inside the overlay closes it (the page changes under it).
  const closeOnLink = (e) => {
    if (e.target instanceof Element && e.target.closest('a[href]')) setOverlay(false)
  }

  /* ---------- branch ---------- */
  const serverBranch = shell.allBranches ? ALL_BRANCHES : shell.branchId
  const [branch, setBranch] = useOptimisticProp(serverBranch)
  const onBranchChange = async (id) => {
    if (id === branch) return
    setBranch(id)
    // On a record page, open its list: the record may not be in the new branch (2026-12-28 404 fix).
    markManualSwitch()
    const list = listPathOf(pathname)
    if (list) router.replace(list)
    try {
      await postAction('/api/actions/shell/branch', { branchId: id })
      router.refresh()
    } catch (e) {
      setBranch(null)
      errorToast(e)
    }
  }

  /* ---------- bookings status ---------- */
  const [status, setStatus] = useOptimisticProp(shell.bookingsStatus?.status ?? BOOKINGS_STATUS.accepting)
  const onStatusChange = React.useCallback(
    async (next, { until, resumeAt } = {}) => {
      setStatus(next)
      try {
        const body = next === BOOKINGS_STATUS.paused ? { status: next, until: UNTIL[until] ?? 'resume', resumeAt: resumeAt ?? null } : { status: next }
        await postAction('/api/actions/shell/bookings-status', body)
        router.refresh()
        return true
      } catch (e) {
        setStatus(null)
        errorToast(e)
        return false
      }
    },
    [setStatus, router, errorToast],
  )
  const { resume } = useBookingsStatusActions(onStatusChange)
  const forbidden = shell.canPause ? undefined : tc('errors.forbidden')
  const times = React.useMemo(() => pauseTimes(shell.now), [shell.now])

  /* ---------- identity ---------- */
  const provider = { name: shell.org?.name ?? '', branch: t('branch.all') }
  // branchNames: the user menu's «ملفي الشخصي» lists them (shell.branches = the user's own branches).
  const user = React.useMemo(() => (shell.user ? { ...shell.user, branchNames: (shell.branches ?? []).map((b) => b.name) } : undefined), [shell.user, shell.branches])
  const onLogout = () => notify.info(tc('comingSoon'))
  const nav = {
    counts: countsHidden ? {} : shell.counts,
    hiddenModules: shell.hiddenModules,
    closingModules: shell.closingModules ?? [], // v1.1 #10: sidebar badge «مقفلة» / rail dot (PortalSidebar / PortalRail)
    provider,
    branch,
    branches: shell.branches,
    onBranchChange,
    showAllBranches: shell.branches.length > 1,
    user,
    onLogout,
  }

  return (
    <div ref={rootRef} data-slot="app-shell" className="flex min-h-dvh bg-background">
      <div data-shell-nav className="sticky top-0 z-20 flex h-dvh shrink-0 self-start">
        {!collapsed && <PortalSidebar {...nav} onCollapse={() => persistCollapsed(true)} className="max-lg:hidden" />}
        <PortalRail {...nav} onExpand={onExpand} className={collapsed ? undefined : 'lg:hidden'} />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader
          crumbs={pageCrumbs ?? undefined}
          status={status}
          onStatusChange={onStatusChange}
          statusDisabledReason={forbidden}
          {...times}
          unread={shell.unread}
          user={user}
          onLogout={onLogout}
        />
        <main id="main" data-slot="app-content" className="flex min-w-0 flex-1 flex-col gap-6 p-8 max-lg:p-6 max-md:gap-4 max-md:p-4">
          {status === BOOKINGS_STATUS.paused && <PausedBanner onResume={resume} resumeDisabledReason={forbidden} />}
          {children}
        </main>
      </div>

      <Sheet open={overlay} onOpenChange={setOverlay}>
        <SheetContent
          side="start"
          showCloseButton={false}
          aria-describedby={undefined}
          className="w-64 border-0 lg:hidden"
          onClickCapture={closeOnLink}
          onCloseAutoFocus={(e) => {
            if (expandRef.current?.isConnected) {
              e.preventDefault()
              expandRef.current.focus()
            }
          }}
        >
          <SheetTitle className="sr-only">{t('nav.main')}</SheetTitle>
          <PortalSidebar {...nav} onCollapse={() => setOverlay(false)} className="border-e-0" />
        </SheetContent>
      </Sheet>
    </div>
  )
}
