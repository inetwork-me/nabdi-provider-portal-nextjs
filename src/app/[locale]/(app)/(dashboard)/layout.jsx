import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { PageContextProvider } from '@/components/portal/pages/page-context'
import { PageStack } from '@/components/portal/pages/module-page'
import { DashboardTop } from '@/components/portal/pages/dashboard/dashboard-top'
import { DashboardLoading } from '@/components/portal/pages/dashboard/dashboard-states'
import { DEMO_TODAY } from '@/lib/dates'

// / — Dashboard (A 5:3, 56:5028 / EN 61:6721). The greeting row (signed-in user's first name, today, current branch)
// lives here so it stays above the Loading and Error states (WAVE1_MAP §3); page / loading / error are the body.
export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  )
}

async function DashboardFrame({ children }) {
  await connection()
  const s = await getSession()
  return (
    <PageContextProvider value={{ role: s.role, hiddenModules: s.hiddenModules, counts: s.counts }}>
      <PageStack>
        <DashboardTop
          userName={s.user?.name ?? null}
          branchName={s.branch?.name ?? null}
          allBranches={s.allBranches}
          today={s.settings?.today ?? DEMO_TODAY}
        />
        {children}
      </PageStack>
    </PageContextProvider>
  )
}
