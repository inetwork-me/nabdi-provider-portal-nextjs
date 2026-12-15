import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { usersPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'
import { SettingsSkeleton } from '@/components/portal/settings/facility/section-head'
import { UsersView } from '@/components/portal/settings/users/users-view'

// /settings/users — Users & permissions (AR 2023:2083 / 768 2023:2978 · EN 2031:13031 / 2031:14031; map §2 Pass A,
// §7.3). Roles without users-permissions go back to /settings (SectionGate). ?page= (8 per page, Q7).
export default function Page({ params, searchParams }) {
  return (
    <SectionGate section="users" params={params}>
      <PageStack>
        <RouteTop />
        <Suspense fallback={<SettingsSkeleton kind="table" stats />}>
          <Body searchParams={searchParams} />
        </Suspense>
      </PageStack>
    </SectionGate>
  )
}

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

async function Body({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  return <UsersView data={await usersPage(s, { page: Number(one(sp.page)) || 1 })} />
}
