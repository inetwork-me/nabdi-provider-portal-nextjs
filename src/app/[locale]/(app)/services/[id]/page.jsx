import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { serviceDetail } from '@/lib/server/services'
import { PageStack } from '@/components/portal/pages/module-page'
import { ServicesProvider } from '@/components/portal/services/overlays'
import { ServicesTop } from '@/components/portal/services/services-top'
import { ServiceDetailView } from '@/components/portal/services/detail-view'
import { ServicesDevState, ServicesSkeleton } from '@/components/portal/services/states'
import { overlayOptions } from '../_data'

// /services/:id — Service detail (2020:2285 / EN 2023:9000; 768 2020:2862 / 2023:9745). Crumb = the service name;
// unknown or deleted id → notFound().
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ServicesTop />
            <ServicesSkeleton kind="detail" />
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
  const [{ id }, s] = await Promise.all([params, getSession()])
  const data = await serviceDetail(s, decodeURIComponent(id))
  if (!data) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'service', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const options = await overlayOptions(s)
  return (
    <ServicesProvider options={options}>
      <ServicesDevState kind="detail">
        <ServiceDetailView data={data} branches={options.branches} />
      </ServicesDevState>
    </ServicesProvider>
  )
}
