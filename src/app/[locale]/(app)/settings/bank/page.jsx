import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { bankPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'
import { SectionDevState, SectionHead, SectionSkeleton } from '@/components/portal/settings/contract/section-frame'
import { BankView } from '@/components/portal/settings/bank/bank-view'

// /settings/bank — Bank & collection (AR 2024:4369 / EN 2031:17922) + Dialog Change bank (2029:8317).
export default function Page({ params }) {
  return (
    <SectionGate section="bank" params={params}>
      <PageStack>
        <RouteTop />
        <SectionHead section="bank" />
        <Suspense fallback={<SectionSkeleton section="bank" />}>
          <Body />
        </Suspense>
      </PageStack>
    </SectionGate>
  )
}

async function Body() {
  await connection()
  const data = await bankPage(await getSession())
  return (
    <SectionDevState section="bank">
      <BankView data={data} />
    </SectionDevState>
  )
}
