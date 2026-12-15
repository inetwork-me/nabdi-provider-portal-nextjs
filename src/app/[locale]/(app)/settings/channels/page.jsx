import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { channelsPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'
import { SectionDevState, SectionHead, SectionSkeleton } from '@/components/portal/settings/contract/section-frame'
import { ChannelsView } from '@/components/portal/settings/channels/channels-view'

// /settings/channels — Booking channels (AR 2025:5723 / EN 2031:20786). Same data as Schedule › Rules (Wave 3 D11).
export default function Page({ params }) {
  return (
    <SectionGate section="channels" params={params}>
      <PageStack>
        <RouteTop />
        <SectionHead section="channels" />
        <Suspense fallback={<SectionSkeleton section="channels" />}>
          <Body />
        </Suspense>
      </PageStack>
    </SectionGate>
  )
}

async function Body() {
  await connection()
  const data = await channelsPage(await getSession())
  return (
    <SectionDevState section="channels">
      <ChannelsView data={data} />
    </SectionDevState>
  )
}
