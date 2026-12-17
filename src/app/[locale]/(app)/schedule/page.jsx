import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowOf } from '@/lib/server/bookings'
import { workingDaysFor } from '@/lib/server/schedule'
import { dayOf } from '@/lib/domain/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { WorkingDaysView } from '@/components/portal/schedule/hours/working-days-view'

// /schedule — Working days tab (2005:55 / EN 2016:6925). cacheComponents: session + store reads sit inside Suspense;
// the fallback keeps the Wave 1 top (crumbs, tabs, «احفظ التغييرات») over the table skeleton.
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
        <WorkingDays searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function WorkingDays({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const data = await workingDaysFor(s, { branchId: typeof sp?.branch === 'string' ? sp.branch : undefined })
  // key: a branch change starts the view again. A save only reloads the form values (the view stays mounted, so a
  // dialog opened right after a save stays open).
  return <WorkingDaysView key={data.branchId} data={data} today={dayOf(nowOf(s))} />
}
