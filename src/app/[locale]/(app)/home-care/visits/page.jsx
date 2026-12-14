import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { visitsPage } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { DispatchProvider } from '@/components/portal/home-care/dispatch/provider'
import { HomeCareTop } from '@/components/portal/home-care/dispatch/home-care-top'
import { VisitOverlaysProvider } from '@/components/portal/home-care/visits/visit-overlays'
import { VisitsView } from '@/components/portal/home-care/visits/visits-view'
import { exportHref, parseVisitsParams } from '@/components/portal/home-care/visits/params'
import { HomeCareDevState, VisitsSkeleton } from '@/components/portal/home-care/states/states'

// /home-care/visits — Visits tab (AR 2026:1105 / EN 2037:7737; 768 2026:1942 / 2037:8683). Filters in the URL
// (?q=&range=&status=&practitioner=&page=); visitsPage filters, sorts newest first and pages (10). Field users see their
// own visits only, without Auto-assign / Export (map §9). «صدّر» → GET /api/actions/home-care/export with the filters.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <HomeCareTop autoAssign="disabled" />
            <VisitsSkeleton />
          </>
        }
      >
        <Visits searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Visits({ searchParams }) {
  await connection()
  const [s, sp, locale] = await Promise.all([getSession(), searchParams, getLocale()])
  const filters = parseVisitsParams(sp)
  const data = await visitsPage(s, { q: filters.q, range: filters.range, status: filters.status, practitionerId: filters.practitioner, page: filters.page })
  const today = nowFor(s.settings).slice(0, 10)
  return (
    <DispatchProvider>
      <VisitOverlaysProvider>
        <HomeCareDevState kind="visits">
          <HomeCareTop
            autoAssign={data.own ? 'hidden' : data.canAutoAssign ? 'ready' : 'none'}
            exportHref={data.canExport ? exportHref(filters, locale) : undefined}
            exportCount={data.total}
          />
          <VisitsView data={data} filters={{ ...filters, page: data.page }} today={today} />
        </HomeCareDevState>
      </VisitOverlaysProvider>
    </DispatchProvider>
  )
}
