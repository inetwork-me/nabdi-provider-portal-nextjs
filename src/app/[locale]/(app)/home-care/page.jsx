import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { dispatchFor } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { DispatchProvider } from '@/components/portal/home-care/dispatch/provider'
import { HomeCareTop } from '@/components/portal/home-care/dispatch/home-care-top'
import { DispatchView } from '@/components/portal/home-care/dispatch/dispatch-view'
import { DispatchEmpty, DispatchSkeleton, HomeCareDevState } from '@/components/portal/home-care/states/states'

// /home-care — Daily dispatch tab (AR 2025:54 / EN 2037:5402; 768 2025:1151 / 2037:6738). dispatchFor(s) guards the
// tab (module hidden → Dashboard; field → Visits; doctor → Care plans) and computes every number (D3). No visit today
// at all → the drawn Empty state (2034:4951) with Auto-assign disabled («ما فيه زيارات تنتظر التوزيع.», D15).
export default function Page() {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <HomeCareTop autoAssign="disabled" />
            <DispatchSkeleton />
          </>
        }
      >
        <Dispatch />
      </Suspense>
    </PageStack>
  )
}

async function Dispatch() {
  await connection()
  const s = await getSession()
  const data = await dispatchFor(s)
  const empty = data.kpis.visitsToday === 0 && data.awaiting.length === 0 && data.assigned.length === 0
  return (
    <DispatchProvider>
      <HomeCareDevState kind="dispatch">
        <HomeCareTop autoAssign={data.canAutoAssign ? 'ready' : 'none'} />
        {empty ? <DispatchEmpty /> : <DispatchView data={data} />}
      </HomeCareDevState>
    </DispatchProvider>
  )
}
