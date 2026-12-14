import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { pendingFor } from '@/lib/server/services'
import { PageStack } from '@/components/portal/pages/module-page'
import { ServicesProvider } from '@/components/portal/services/overlays'
import { ServicesTop } from '@/components/portal/services/services-top'
import { PendingView } from '@/components/portal/services/pending-view'
import { ServicesDevState, ServicesSkeleton } from '@/components/portal/services/states'
import { overlayOptions } from '../_data'

// /services/pending — Pending review tab (2018:1187 / EN 2023:6249; 768 2018:1835 / 2023:7044): the open Nabdi
// requests (pending + declined) as equal-height cards.
export default function Page() {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <ServicesTop />
            <ServicesSkeleton kind="pending" />
          </>
        }
      >
        <Pending />
      </Suspense>
    </PageStack>
  )
}

async function Pending() {
  await connection()
  const s = await getSession()
  const [data, options] = await Promise.all([pendingFor(s), overlayOptions(s)])
  return (
    <ServicesProvider options={options}>
      <ServicesDevState kind="pending">
        <ServicesTop />
        <PendingView data={data} />
      </ServicesDevState>
    </ServicesProvider>
  )
}
