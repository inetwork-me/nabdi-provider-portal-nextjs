import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { calendarData } from '@/components/portal/bookings/calendar/calendar-data'
import { CalendarView } from '@/components/portal/bookings/calendar/calendar-view'
import { CalendarSkeleton } from '@/components/portal/bookings/calendar/calendar-skeleton'

// /bookings/calendar — Calendar tab: ?view=day|week|month (21:6651 day · 21:7769 week · 22:7741 month), ?date=, ?group=.
// cacheComponents: the session, the query and the store are request data, read inside this page's own Suspense.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<CalendarSkeleton />}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Calendar({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const data = await calendarData(s, { view: sp.view, date: sp.date, group: sp.group, doctor: sp.doctor })
  return <CalendarView data={data} />
}
