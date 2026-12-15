import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { branchesPage } from '@/lib/server/settings'
import { can } from '@/lib/domain/roles'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SettingsSkeleton } from '@/components/portal/settings/facility/section-head'
import { BranchesView } from '@/components/portal/settings/branches/branches-view'

// /settings/branches — Branches (AR 2020:1004 / 768 2020:1532 · EN 2031:10398 / 2031:11104; map §2 Pass A, §7.1, §7.8).
// Every branch of the org is listed; a branch admin edits their own rows only (Q28). The Branch sheet carries the Q3
// open-visits warning; «وقّف الحجوزات مؤقتًا» reuses the shell Pause dialog (Q10).
export default function Page() {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<SettingsSkeleton kind="table" />}>
        <Body />
      </Suspense>
    </PageStack>
  )
}

async function Body() {
  await connection()
  const s = await getSession()
  const data = await branchesPage(s)
  return (
    <BranchesView
      data={{ ...data, current: s.allBranches ? 'all' : (s.branch?.id ?? null), canPause: can(s.role, 'pause-bookings'), now: s.settings?.now ?? null }}
    />
  )
}
