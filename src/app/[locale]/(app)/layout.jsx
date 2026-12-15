import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { accessOverrides, can, ROLE_LABELS } from '@/lib/domain/roles'
import { CrumbsProvider } from '@/components/portal/app-shell/page-crumbs'
import { AppShell } from '@/components/portal/app-shell/app-shell'
import { ShellSkeleton } from '@/components/portal/app-shell/shell-skeleton'
import { SupportProvider } from '@/components/portal/help/support-provider'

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
  return (
    <SupportProvider branches={shell.branches} branchId={shell.branchId}>
      <AppShell shell={shell}>{children}</AppShell>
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
      ? { name: s.user.name, initials: s.user.initials, role: s.user.title ?? ROLE_LABELS[s.role] ?? '' }
      : null,
    canPause: can(s.role, 'pause-bookings'),
    hiddenModules: s.hiddenModules,
    counts: s.counts,
    unread: s.unread,
    bookingsStatus: s.bookingsStatus,
    sidebarCollapsed: Boolean(s.prefs?.sidebarCollapsed),
    now: s.settings?.now ?? null,
    accessOverrides: accessOverrides(), // Q4: the saved permissions matrix (set by getSession)
  }
}
