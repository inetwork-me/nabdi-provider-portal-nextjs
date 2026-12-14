import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { staffOptionsFor, staffWeekFor } from '@/lib/server/schedule'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { StaffWeekView } from '@/components/portal/schedule/staff/staff-week-view'

// /schedule/staff — Staff schedules tab (2007:1075 / EN 2016:8579). `?week=<ISO>` (any day of the week, Sunday used)
// and `?branch=`. Reads inside Suspense (cacheComponents); the fallback keeps the Wave 1 top over the grid skeleton.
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
        <Staff searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Staff({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const branchId = typeof sp?.branch === 'string' ? sp.branch : undefined
  const weekStart = typeof sp?.week === 'string' ? sp.week : undefined
  const [data, staffOptions] = await Promise.all([staffWeekFor(s, { branchId, weekStart }), staffOptionsFor(s, { branchId })])
  const branches = s.branches.map((b) => ({ id: b.id, name: b.name, short: b.short }))
  return <StaffWeekView data={data} staffOptions={staffOptions} branches={branches} />
}
