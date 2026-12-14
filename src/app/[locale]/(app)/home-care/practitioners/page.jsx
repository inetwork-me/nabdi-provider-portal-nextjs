import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { formOptions, practitionersFor } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { PractitionersSkeleton } from '@/components/portal/home-care/practitioners/skeleton'
import { PractitionersView } from '@/components/portal/home-care/practitioners/practitioners-view'

// /home-care/practitioners — Practitioners tab (AR 2026:3712 / EN 2037:10965; 768 2026:4308 / 2037:11771).
// Filters in the URL (?q=&profession=); the server filters (practitionersFor). ?open=<id> opens the profile sheet.
// Reads inside Suspense; the fallback keeps the Wave 1 top (crumbs + tabs + «أضف ممارس»).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <PractitionersSkeleton />
          </>
        }
      >
        <List searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function List({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const q = typeof sp.q === 'string' ? sp.q.slice(0, 80) : ''
  const profession = typeof sp.profession === 'string' ? sp.profession : 'all'
  const data = await practitionersFor(s, { q, profession })
  const o = await formOptions(s)
  const options = {
    districts: o.districts,
    branches: o.branches,
    dailyLimits: o.dailyLimits,
    professions: o.professions,
  }
  const branchNames = Object.fromEntries(s.branches.map((b) => [b.id, { name: b.name, short: b.short ?? null }]))
  return <PractitionersView data={data} options={options} branchNames={branchNames} defaultBranch={s.branch?.id} />
}
