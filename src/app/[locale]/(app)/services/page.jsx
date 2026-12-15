import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { catalogPage } from '@/lib/server/services'
import { PageStack } from '@/components/portal/pages/module-page'
import { ServicesProvider } from '@/components/portal/services/overlays'
import { ServicesTop } from '@/components/portal/services/services-top'
import { CatalogView, ServicesEmpty } from '@/components/portal/services/catalog-view'
import { ServicesDevState, ServicesSkeleton } from '@/components/portal/services/states'
import { catalogQuery, parseCatalogParams } from '@/components/portal/services/params'
import { overlayOptions } from './_data'

// /services — My services tab (2017:54 / EN 2023:3872; 768 2017:1282 / 2023:5281). Filters live in the URL
// (?q=&category=&visit=&clinic=&page=); the server filters and pages (catalogPage, 9 per page). No services at all → the
// drawn Empty state (2022:3590) with only «أضف خدمة» in the top.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ServicesTop primaryOnly />
            <ServicesSkeleton kind="list" />
          </>
        }
      >
        <List searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function List({ searchParams }) {
  await connection()
  const [s, sp, locale] = await Promise.all([getSession(), searchParams, getLocale()])
  const filters = parseCatalogParams(sp)
  const [data, options] = await Promise.all([
    catalogPage(s, { q: filters.q, category: filters.category, visitType: filters.visit, clinicId: filters.clinic, page: filters.page }),
    overlayOptions(s),
  ])
  const qs = catalogQuery({ ...filters, page: 1 })
  return (
    <ServicesProvider options={options}>
      <ServicesDevState kind="list">
        {data.stats.total === 0 ? (
          <>
            <ServicesTop primaryOnly />
            <ServicesEmpty />
          </>
        ) : (
          <>
            <ServicesTop exportHref={`/${locale}/services/export${qs ? `?${qs}` : ''}`} />
            <CatalogView data={data} filters={filters} />
          </>
        )}
      </ServicesDevState>
    </ServicesProvider>
  )
}
