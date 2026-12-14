import { Suspense } from 'react'
import { connection } from 'next/server'
import { getLocale } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { catalogPage, logFor } from '@/lib/server/services'
import { PageStack } from '@/components/portal/pages/module-page'
import { ServicesProvider } from '@/components/portal/services/overlays'
import { ServicesTop } from '@/components/portal/services/services-top'
import { LogView } from '@/components/portal/services/log-view'
import { ServicesDevState, ServicesSkeleton } from '@/components/portal/services/states'
import { parseLogParams } from '@/components/portal/services/params'
import { overlayOptions } from '../_data'

// /services/log — Change log tab (2019:1748 / EN 2023:7693; 768 2019:2342 / 2023:8435). Filters in the URL
// (?q=&result=&days=&service=); logFor filters period / service / result, the name search runs here.
// «صدّر السجل» → GET /api/actions/services/export-log with the same filters.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ServicesTop />
            <ServicesSkeleton kind="log" />
          </>
        }
      >
        <Log searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Log({ searchParams }) {
  await connection()
  const [s, sp, locale] = await Promise.all([getSession(), searchParams, getLocale()])
  const filters = parseLogParams(sp)
  const days = filters.days === 'all' ? 'all' : Number(filters.days)
  const [log, catalog, options] = await Promise.all([
    logFor(s, { days, serviceId: filters.service || null, result: filters.result }),
    catalogPage(s, { perPage: 1000 }),
    overlayOptions(s),
  ])
  const q = filters.q.trim().toLowerCase()
  // Same-minute rows (the demo clock is fixed): newest id first.
  const seq = (id) => Number(String(id).split('-').pop()) || 0
  const sorted = [...log.rows].sort((a, b) => b.at.localeCompare(a.at) || seq(b.id) - seq(a.id))
  const rows = q ? sorted.filter((r) => r.serviceName?.ar?.includes(filters.q.trim()) || r.serviceName?.en?.toLowerCase().includes(q)) : sorted
  const named = log.services.find((x) => x.id === filters.service)?.name ?? catalog.rows.find((x) => x.id === filters.service)?.name
  const exportQs = new URLSearchParams({ locale, days: String(days), ...(filters.service ? { service: filters.service } : {}), ...(filters.result !== 'all' ? { result: filters.result } : {}) })
  return (
    <ServicesProvider options={options}>
      <ServicesDevState kind="log">
        <ServicesTop exportHref={`/api/actions/services/export-log?${exportQs}`} />
        <LogView rows={rows} filters={filters} linkable={catalog.rows.map((x) => x.id)} serviceName={named?.[locale] ?? named?.ar ?? ''} />
      </ServicesDevState>
    </ServicesProvider>
  )
}
