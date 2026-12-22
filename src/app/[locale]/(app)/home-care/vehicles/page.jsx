import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale } from 'next-intl/server'
import { redirect } from '@/i18n/navigation'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { vehicleAccess, visitsPage } from '@/lib/server/homecare'
import { ownVehicleCode, vehiclesPage } from '@/lib/server/vehicles'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VehiclesView } from '@/components/portal/home-care/vehicles/vehicles-view'
import { VehiclesSkeleton } from '@/components/portal/home-care/vehicles/states'

// /home-care/vehicles — v1.2 Vehicles tab (B 2068:12687 / EN 2073:15687; 768 2068:13701 / EN 2073:16814; brief §7.1).
// Filters in the URL (?q=&status=&type=&service=); ?add=1 opens the Add sheet. Field users (vehicleAccess 'own') never
// see the list (D9): they go to their own vehicle today, or to Visits when they have none.
// `gaps` = per vehicle, the first of today's visits whose coverage is not «covered» (missing first) — the list's
// coverage cell opens that visit's coverage popover (→ Change vehicle / Substitute).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <VehiclesSkeleton />
          </>
        }
      >
        <Vehicles searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

const RANK = { missing: 0, none: 0, late: 1 }

async function Vehicles({ searchParams }) {
  await connection()
  const [s, sp, locale] = await Promise.all([getSession(), searchParams, getLocale()])
  if (vehicleAccess(s) === 'own') {
    const code = await ownVehicleCode(s)
    redirect({ href: code ? `/home-care/vehicles/${code}` : '/home-care/visits', locale })
  }
  const str = (v) => (typeof v === 'string' ? v : undefined)
  const data = await vehiclesPage(s, { q: str(sp.q) ?? '', status: str(sp.status) ?? 'all', type: str(sp.type) ?? 'all', serviceId: str(sp.service) ?? 'all' })
  const visits = await visitsPage(s, { range: 'today', perPage: 50 })
  const gaps = {}
  for (const v of [...(visits.rows ?? [])].sort((a, b) => String(a.time).localeCompare(String(b.time)))) {
    const c = v.coverage
    const code = c?.vehicleCode ?? v.vehicleCode
    if (!code || !(c?.state in RANK)) continue
    if (!gaps[code] || RANK[c.state] < RANK[gaps[code].coverage.state]) gaps[code] = v
  }
  const today = nowFor(s.settings).slice(0, 10)
  return <VehiclesView data={data} gaps={gaps} today={today} defaultBranch={s.branch?.id} />
}
