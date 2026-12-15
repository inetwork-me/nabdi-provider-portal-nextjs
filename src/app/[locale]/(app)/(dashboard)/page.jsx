import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { refuseTo } from '@/lib/server/bookings'
import { dashboardFor, dashboardRedirect } from '@/lib/server/dashboard'
import { StateSkeleton } from '@/components/portal/pages/states'
import { DashboardBody } from '@/components/portal/pages/dashboard/dashboard-states'
import { DashboardHome } from '@/components/portal/dashboard/dashboard-home'
import { DashboardEmpty } from '@/components/portal/dashboard/dashboard-empty'

// / — Dashboard body (A 5:3; Wave 7 map §2, WAVE7_PLUMBING D3–D7). dashboardFor(s) never redirects; the field user
// (Q6) goes to their visits first (dashboardRedirect only when that tab opens for them, so `/` ↔ Visits can't loop).
// Home / Empty (Q16: setup not complete; dev `?state=empty` forces it). Dev `?state=loading|error` = DashboardBody.
export default function DashboardPage({ searchParams }) {
  return (
    <Suspense fallback={<StateSkeleton kind="dashboard" />}>
      <Body searchParams={searchParams} />
    </Suspense>
  )
}

async function Body({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const to = dashboardRedirect(s)
  if (to) await refuseTo(to)
  const data = await dashboardFor(s, { forceEmpty: process.env.NODE_ENV !== 'production' && sp?.state === 'empty' })
  return <DashboardBody>{data.empty ? <DashboardEmpty data={data} /> : <DashboardHome data={data} />}</DashboardBody>
}
