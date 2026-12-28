import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { newBookingData } from '@/components/portal/bookings/new/new-booking-data'
import { NewBookingView } from '@/components/portal/bookings/new/new-booking-view'

// /bookings/new — New booking (29:9575; only step 4 is drawn). ?service= / ?doctor= drive the server-computed slots;
// ?date= / ?patient= / ?doctor= prefill (e.g. from the calendar). Page top = crumbs only (Home › Bookings › New booking).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<StateSkeleton kind="cards" />}>
        <NewBooking searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function NewBooking({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const data = await newBookingData(s, { service: sp.service, doctor: sp.doctor, date: sp.date, patient: sp.patient, channel: sp.channel })
  return <NewBookingView data={data} />
}
