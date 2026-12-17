import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { rulesFor } from '@/lib/server/schedule'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { RulesView } from '@/components/portal/schedule/rules/rules-view'

// /schedule/rules — Booking rules tab (2008:2507 / EN 2016:10236). `?branch=`. Reads inside Suspense
// (cacheComponents); the fallback keeps the Wave 1 top (crumbs, tabs, «احفظ القواعد») over the skeleton.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <StateSkeleton kind="table7" />
          </>
        }
      >
        <Rules searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Rules({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const data = await rulesFor(s, { branchId: typeof sp?.branch === 'string' ? sp.branch : undefined })
  const branches = s.branches.map((b) => ({ id: b.id, name: b.name, short: b.short }))
  // key: a branch change starts the view again. A save only reloads the form values (dialogs stay open).
  return <RulesView key={data.branchId} data={data} branches={branches} />
}
