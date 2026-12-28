import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { visitsPage } from '@/lib/server/homecare'
import { vehicleDetail } from '@/lib/server/vehicles'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VehicleDetailView } from '@/components/portal/home-care/vehicles/vehicle-detail-view'
import { VehicleDetailSkeleton } from '@/components/portal/home-care/vehicles/states'

// /home-care/vehicles/:code — v1.2 Vehicle page (B 2069:2 / EN 2073:*; 768 2069:1580; field 2069:2209; brief §7.2).
// Crumb = the code (LTR). vehicleDetail guards the module (field users: their own vehicle only; anything else → 404).
// The coverage note's visit is read from today's visits so «انقلها لـ HC-01» / «غيّر المركبة» open Change vehicle.
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <VehicleDetailSkeleton />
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
  const { code } = await params
  const s = await getSession()
  const detail = await vehicleDetail(s, decodeURIComponent(code))
  if (!detail) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'vehicle', decodeURIComponent(code))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  let noteVisit = null
  if (detail.note?.visitId && detail.rights.changeVehicle) {
    const visits = await visitsPage(s, { range: 'today', perPage: 50 })
    noteVisit = visits.rows?.find((r) => r.id === detail.note.visitId) ?? null
  }
  const today = nowFor(s.settings).slice(0, 10)
  return <VehicleDetailView detail={detail} noteVisit={noteVisit} today={today} />
}
