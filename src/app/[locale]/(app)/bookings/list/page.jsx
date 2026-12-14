import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { bookingsFor, nowOf } from '@/lib/server/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { ListView } from '@/components/portal/bookings/list/list-view'
import { BookingsSkeleton, DevState } from '@/components/portal/bookings/requests/page-states'

// /bookings/list — List tab (18:5745 / EN 33:13105). All bookings of the branch scope; filters run on the client.
// Awaiting requests (Hind NB-B-4821) are not bookings and stay out of the list until accepted (lead decision).
export default function Page() {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<BookingsSkeleton kind="list" />}>
        <DevState kind="list">
          <List />
        </DevState>
      </Suspense>
    </PageStack>
  )
}

async function List() {
  await connection()
  const s = await getSession()
  const rows = await bookingsFor(s)
  return <ListView rows={rows} serverNow={nowOf(s)} />
}
