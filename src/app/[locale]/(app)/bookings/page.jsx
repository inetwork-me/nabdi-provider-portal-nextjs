import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowOf, requestStats, requestsFor } from '@/lib/server/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { RequestsView } from '@/components/portal/bookings/requests/requests-view'
import { BookingsSkeleton, DevState } from '@/components/portal/bookings/requests/page-states'

// /bookings — New requests tab (17:5726 / EN 33:11387). cacheComponents: session + store reads sit inside Suspense.
export default function Page() {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<BookingsSkeleton kind="requests" />}>
        <DevState kind="requests">
          <Requests />
        </DevState>
      </Suspense>
    </PageStack>
  )
}

async function Requests() {
  await connection()
  const s = await getSession()
  const [requests, stats] = await Promise.all([requestsFor(s), requestStats(s)])
  return <RequestsView requests={requests} stats={stats} serverNow={nowOf(s)} />
}
