import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { bookingById, nowOf } from '@/lib/server/bookings'
import { readCollection } from '@/lib/server/store'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { BookingDetailView } from '@/components/portal/bookings/detail/detail-view'
import { BookingsSkeleton } from '@/components/portal/bookings/requests/page-states'

// /bookings/:id — Booking detail (27:9003 / EN 35:19692). Crumb = the booking id (as drawn). Reads inside Suspense;
// the fallback keeps the Wave 1 top (crumbs + actions row) while the booking loads.
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <BookingsSkeleton kind="detail" />
          </>
        }
      >
        <Detail params={params} />
      </Suspense>
    </PageStack>
  )
}

async function Detail({ params }) {
  await connection()
  const { id } = await params
  const s = await getSession()
  const booking = await bookingById(s, decodeURIComponent(id))
  if (!booking) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'booking', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const [users, payments] = await Promise.all([readCollection('users'), readCollection('payments')])
  // v1.3 payment card (A 116:29268): «طريقة الدفع مدى» for a booking paid online.
  const paymentMethod = payments.find((p) => p.bookingId === booking.id && p.payment === 'online')?.method ?? null
  // Only what the activity log needs (actor name + title for the «قبلت» / «قبل» form).
  const actors = Object.fromEntries(users.map((u) => [u.id, { name: u.name, title: u.title ?? null }]))
  return <BookingDetailView booking={booking} users={actors} serverNow={nowOf(s)} paymentMethod={paymentMethod} />
}
