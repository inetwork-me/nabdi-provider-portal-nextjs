import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { accessOverrides, can, ROLE_LABELS } from '@/lib/domain/roles'
import { suggestedFor, toursFor, tourProgress } from '@/lib/domain/tours'
import { CrumbsProvider } from '@/components/portal/app-shell/page-crumbs'
import { AppShell } from '@/components/portal/app-shell/app-shell'
import { ShellSkeleton } from '@/components/portal/app-shell/shell-skeleton'
import { SupportProvider } from '@/components/portal/help/support-provider'
import { TourProvider } from '@/components/portal/tours/tour-host'
import { activeTourFor, tourCardFor } from '@/lib/server/help'

/**
 * The portal shell around every page (brief §5d, WAVE1_MAP §1 + §6): sidebar / rail, header with crumbs, bookings
 * status, paused banner, branch switcher, user menu. cacheComponents is on: the session (cookies + store) is read in
 * an async child inside <Suspense>, with a shell skeleton as the fallback.
 */
export default function AppLayout({ children }) {
  return (
    <CrumbsProvider>
      <Suspense fallback={<ShellSkeleton />}>
        <SessionShell>{children}</SessionShell>
      </Suspense>
    </CrumbsProvider>
  )
}

async function SessionShell({ children }) {
  await connection()
  const s = await getSession()
  const shell = toShellProps(s)
  // Guided tours v2: the running tour (resumes after a reload) and the tour keys this user can run (quick tour, resume
  // check); a failing read never breaks the shell.
  const tour = await activeTourFor(s).catch(() => null)
  // The user menu «جولة سريعة» lists the page's module flows (done ones ticked), the Dashboard the suggested ones, and
  // «كل الجولات» opens the Help Sheet in place.
  const opts = { hiddenModules: s.hiddenModules ?? [] }
  const tours = {
    userId: s.user?.id ?? null,
    available: s.role ? toursFor(s.role, opts).map((t) => t.key) : [],
    suggested: s.role ? suggestedFor(s.role, opts).map((t) => t.key) : [],
    done: Object.keys(tourProgress(s.user?.prefs).done),
    card: s.role ? tourCardFor(s) : null,
  }
  return (
    <SupportProvider branches={shell.branches} branchId={shell.branchId}>
      <TourProvider value={tours} initial={tour}>
        <AppShell shell={shell}>{children}</AppShell>
      </TourProvider>
    </SupportProvider>
  )
}

/** Only what the client shell needs (no full settings / user records on the wire). */
function toShellProps(s) {
  const pickBranch = (b) => b && { id: b.id, name: b.name, short: b.short ?? b.name, main: Boolean(b.main) }
  return {
    org: { name: s.org?.name ?? null },
    branches: s.branches.map(pickBranch),
    branchId: s.branch?.id ?? null,
    allBranches: s.allBranches,
    user: s.user
      ? {
          name: s.user.name,
          initials: s.user.initials,
          role: s.user.title ?? ROLE_LABELS[s.role] ?? '',
          // The user menu's own profile dialog (2026-12-28): this user's details only.
          account: {
            roleKey: s.role,
            sex: s.user.sex ?? null,
            title: s.user.title ?? null,
            email: s.user.email ?? null,
            mobile: s.user.mobile ?? null,
            branchIds: s.user.branchIds ?? [],
            twoStep: Boolean(s.user.twoStep),
            passwordChangedAt: s.user.passwordChangedAt ?? null,
          },
        }
      : null,
    canPause: can(s.role, 'pause-bookings'),
    hiddenModules: s.hiddenModules,
    // v1.1 #10: modules in «closing down» mode for the scope (sidebar badge «مقفلة» / rail dot).
    closingModules: s.closingModules ?? [],
    counts: s.counts,
    unread: s.unread,
    bookingsStatus: s.bookingsStatus,
    sidebarCollapsed: Boolean(s.prefs?.sidebarCollapsed),
    now: s.settings?.now ?? null,
    accessOverrides: accessOverrides(), // Q4: the saved permissions matrix (set by getSession)
  }
}
