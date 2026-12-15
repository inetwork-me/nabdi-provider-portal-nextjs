import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { readCollection } from '@/lib/server/store'
import { nowFor } from '@/lib/server/clock'
import { canReadBookings, todayFor } from '@/lib/server/bookings'
import { can } from '@/lib/domain/roles'
import { greetingKey, setupState } from '@/lib/domain/dashboard'
import { PageContextProvider } from '@/components/portal/pages/page-context'
import { PageStack } from '@/components/portal/pages/module-page'
import { DashboardTop } from '@/components/portal/pages/dashboard/dashboard-top'
import { DashboardLoading } from '@/components/portal/pages/dashboard/dashboard-states'
import { DEMO_TODAY } from '@/lib/dates'

// / — Dashboard (A 5:3, 56:5028 / EN 61:6721). The greeting row (signed-in user's first name, today, current branch)
// lives here so it stays above the Loading and Error states (WAVE1_MAP §3); page / loading / error are the body.
// Wave 7: greeting by Riyadh hour (D13); the Empty greeting «أهلًا يا سارة» while set-up is not complete (D5; dev
// `?state=empty` is read on the client); the actions only when bookings are readable (coordinator: none, D3); the
// check-in toast needs the patient + doctor of whatever booking the code finds, so today's bookings (slim) come along.
export default function DashboardLayout({ children }) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardFrame>{children}</DashboardFrame>
    </Suspense>
  )
}

async function DashboardFrame({ children }) {
  await connection()
  const s = await getSession()
  const bookingsOn = Boolean(s.role) && canReadBookings(s)
  const [setupComplete, checkIns] = await Promise.all([setupFor(), bookingsOn && can(s.role, 'check-in') ? checkInLookup(s) : []])
  return (
    <PageContextProvider value={{ role: s.role, hiddenModules: s.hiddenModules, counts: s.counts }}>
      <PageStack>
        <DashboardTop
          userName={s.user?.name ?? null}
          branchName={s.branch?.name ?? null}
          allBranches={s.allBranches}
          today={s.settings?.today ?? DEMO_TODAY}
          greeting={greetingKey(nowFor(s.settings))}
          facility={s.org?.name ?? null}
          setupComplete={setupComplete}
          bookingsOn={bookingsOn}
          checkIns={checkIns}
        />
        {children}
      </PageStack>
    </PageContextProvider>
  )
}

async function setupFor() {
  try {
    const [org, services, schedules, users] = await Promise.all(['org', 'services', 'schedules', 'users'].map((c) => readCollection(c)))
    return setupState({ org, services, schedules, users }).complete
  } catch {
    return true
  }
}

/** Today's bookings, only what the check-in toast reads (patient name + sex, doctor name). */
async function checkInLookup(s) {
  try {
    const today = await todayFor(s)
    return today.bookings.map((b) => ({ id: b.id, patient: { name: b.patient?.name, sex: b.patient?.sex }, doctor: { name: b.doctor?.name } }))
  } catch {
    return []
  }
}
