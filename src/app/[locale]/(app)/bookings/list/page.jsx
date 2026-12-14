import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { bookingsPage, nowOf } from '@/lib/server/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { ListView } from '@/components/portal/bookings/list/list-view'
import { listRanges, parseListParams } from '@/components/portal/bookings/list/list-params'
import { BookingsSkeleton, DevState } from '@/components/portal/bookings/requests/page-states'

// /bookings/list — List tab (18:5745 / EN 33:13105; 768 18:6784 / 33:14278). The filters live in the URL
// (?q=&clinic=&range=&status=&ch=&page=) and the server filters, sorts and pages (bookingsPage, review S5): the
// client gets one page of 8 rows plus the facets for the selects.
// Awaiting requests (Hind NB-B-4821) are not bookings and stay out of the list until accepted (lead decision).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<BookingsSkeleton kind="list" />}>
        <DevState kind="list">
          <List searchParams={searchParams} />
        </DevState>
      </Suspense>
    </PageStack>
  )
}

async function List({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const filters = parseListParams(sp)
  const now = nowOf(s)
  const { from, to } = listRanges(now)[filters.range]
  const data = await bookingsPage(s, {
    from,
    to,
    q: filters.q,
    status: filters.status,
    channel: filters.channels,
    clinicId: filters.clinic,
    page: filters.page,
  })
  return <ListView data={data} filters={filters} serverNow={now} />
}
