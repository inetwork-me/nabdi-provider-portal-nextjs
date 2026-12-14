import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { formOptions, plansFor } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { PlansProvider } from '@/components/portal/home-care/plans/overlays'
import { PlansTop } from '@/components/portal/home-care/plans/plans-top'
import { PlansView } from '@/components/portal/home-care/plans/plans-view'
import { PlansSkeleton } from '@/components/portal/home-care/plans/skeletons'
import { parsePlanParams } from '@/components/portal/home-care/plans/params'

// /home-care/plans — Care plans tab (AR 2026:2517 / EN 2037:9382; 768 2026:3146 / 2037:10240). Filters live in the URL
// (?q=&status=, D11 default «كل الخطط»); the server filters (plansFor). Roles without the tab are redirected by
// plansFor (requireHomeCareTab).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <PlansTop />
            <PlansSkeleton />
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
  const filters = parsePlanParams(sp)
  const data = await plansFor(s, filters)
  const options = await formOptions(s)
  return (
    <PlansProvider options={options} canCreate={data.canCreate}>
      <PlansTop />
      <PlansView data={data} filters={filters} today={options.today} />
    </PlansProvider>
  )
}
