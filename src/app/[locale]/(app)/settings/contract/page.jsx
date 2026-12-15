import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { contractPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'
import { SectionDevState, SectionHead, SectionSkeleton } from '@/components/portal/settings/contract/section-frame'
import { DownloadContractButton } from '@/components/portal/settings/contract/download-button'
import { ContractView } from '@/components/portal/settings/contract/contract-view'

// /settings/contract — Contract & commission (AR 2024:3482 / EN 2031:16680). Read-only for every role that may view it.
export default function Page({ params }) {
  return (
    <SectionGate section="contract" params={params}>
      <PageStack>
        <RouteTop />
        <SectionHead section="contract" actions={<DownloadContractButton />} />
        <Suspense fallback={<SectionSkeleton section="contract" />}>
          <Body />
        </Suspense>
      </PageStack>
    </SectionGate>
  )
}

async function Body() {
  await connection()
  const data = await contractPage(await getSession())
  return (
    <SectionDevState section="contract">
      <ContractView data={data} />
    </SectionDevState>
  )
}
