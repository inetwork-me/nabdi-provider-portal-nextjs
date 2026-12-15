import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { facilityPage } from '@/lib/server/settings'
import { readCollection } from '@/lib/server/store'
import { ratingAverage } from '@/lib/domain/reviews'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SettingsSkeleton } from '@/components/portal/settings/facility/section-head'
import { FacilityView } from '@/components/portal/settings/facility/facility-view'

// /settings — Facility info (AR 2019:55 / 768 2019:925 · EN 2031:8469 / 2031:9596; map §2 Pass A, §7.9). Crumbs
// «الرئيسية › بيانات المنشأة»; the in-content Section head + 5 cards + the save bar. Org-wide writes (D11).
export default function Page() {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<SettingsSkeleton kind="form" />}>
        <Body />
      </Suspense>
    </PageStack>
  )
}

async function Body() {
  await connection()
  const s = await getSession()
  const data = await facilityPage(s)
  // facilityPage rounds ratingAverage()'s object (NaN, reported to the lead): read the average here until it is fixed.
  if (!Number.isFinite(data.rating?.avg)) {
    const stats = await readCollection('reviewStats')
    data.rating = { avg: ratingAverage(stats?.dist).avg, count: stats?.count ?? 0 }
  }
  return <FacilityView data={data} />
}
