import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { todayFor } from '@/lib/server/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { CheckInsView } from '@/components/portal/bookings/check-ins/check-ins-view'
import { BookingsSkeleton, DevState } from '@/components/portal/bookings/requests/page-states'

// /bookings/check-ins — Today's check-ins tab (23:8286 / EN 35:17858). Reads inside Suspense (cacheComponents).
export default function Page() {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<BookingsSkeleton kind="checkIns" />}>
        <DevState kind="checkIns">
          <CheckIns />
        </DevState>
      </Suspense>
    </PageStack>
  )
}

async function CheckIns() {
  await connection()
  const s = await getSession()
  const today = await todayFor(s)
  return <CheckInsView today={today} serverNow={today.now} />
}
