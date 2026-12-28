import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { nowOf } from '@/lib/server/bookings'
import { canOpenStaffPage, staffDetail, staffOptionsFor, readPeople, person } from '@/lib/server/schedule'
import { access } from '@/lib/domain/roles'
import { dayOf } from '@/lib/domain/bookings'
import { PageStack } from '@/components/portal/pages/module-page'
import { ScheduleTop } from '@/components/portal/schedule/states/schedule-top'
import { ScheduleSkeleton } from '@/components/portal/schedule/states/schedule-states'
import { DoctorView } from '@/components/portal/schedule/doctor/doctor-view'

// /schedule/staff/:id — Doctor schedule (2012:2994 / EN 2016:13652; WAVE3_MAP §2.5). Last crumb = the staff member's
// name. Unknown id (or someone outside the user's branches) → notFound(). ?week=YYYY-MM-DD picks the week (Sunday).
// Dev only: ?state=loading|error.
export default function Page({ params, searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ScheduleTop primaryOnly disabled />
            <ScheduleSkeleton view="detail" />
          </>
        }
      >
        <StaffSchedule params={params} searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function StaffSchedule({ params, searchParams }) {
  await connection()
  const [{ id }, sp, s] = await Promise.all([params, searchParams, getSession()])
  const dev = process.env.NODE_ENV !== 'production' ? sp.state : null
  if (dev === 'error') throw new Error('[dev] schedule detail error state')
  const staffId = decodeURIComponent(id)
  // Review S1 (lead decision): only Staff-schedules roles (admin) open anyone's page; everyone else opens their own
  // page only. Someone else's page → Leave & holidays (the tab every role keeps), not a 404.
  if (!canOpenStaffPage(s, staffId)) redirect({ href: '/schedule/leave', locale: await getLocale() })
  const d = await staffDetail(s, staffId, { weekStart: sp.week })
  if (!d) {
    // Someone of another branch only (the working branch moved) → open that branch; unknown id → 404.
    const hidden = await hiddenRecord(s, 'staff', staffId)
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  if (dev === 'loading')
    return (
      <>
        <ScheduleTop primaryOnly disabled />
        <ScheduleSkeleton view="detail" />
      </>
    )
  const [staff, P] = await Promise.all([staffOptionsFor(s), readPeople()])
  const requestOnly = access(s.role, 'leave-holidays') !== 'full'
  const me = s.user ? person(s.user, P.clinics) : null
  return <DoctorView d={d} staff={staff} me={me} requestOnly={requestOnly} today={dayOf(nowOf(s))} />
}
