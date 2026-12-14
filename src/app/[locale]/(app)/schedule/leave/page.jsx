import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowOf } from '@/lib/server/bookings'
import { leavesFor, staffOptionsFor } from '@/lib/server/schedule'
import { dayOf } from '@/lib/domain/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { ScheduleTop } from '@/components/portal/schedule/states/schedule-top'
import { ScheduleSkeleton } from '@/components/portal/schedule/states/schedule-states'
import { LeaveView } from '@/components/portal/schedule/leave/leave-view'

// /schedule/leave — Leave & holidays tab (2011:2300 / EN 2016:11872; WAVE3_MAP §2.4). Reads inside Suspense; the
// fallback keeps the route top. Dev only: ?state=loading|empty|error shows the designed / inferred states.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ScheduleTop primaryOnly disabled />
            <ScheduleSkeleton view="leave" />
          </>
        }
      >
        <Leave searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Leave({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const dev = process.env.NODE_ENV !== 'production' ? sp.state : null
  if (dev === 'error') throw new Error('[dev] schedule leave error state')
  if (dev === 'loading')
    return (
      <>
        <ScheduleTop primaryOnly disabled />
        <ScheduleSkeleton view="leave" />
      </>
    )
  const [data, staff] = await Promise.all([leavesFor(s, { status: 'all' }), staffOptionsFor(s)])
  const view = dev === 'empty' ? { ...data, rows: [] } : data
  const branches = s.branches.map((b) => ({ id: b.id, name: b.name }))
  return <LeaveView data={view} staff={staff} branches={branches} today={dayOf(nowOf(s))} />
}
