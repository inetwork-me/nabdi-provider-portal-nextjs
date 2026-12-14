import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { readCollection } from '@/lib/server/store'
import { settlementsTab } from '@/lib/server/finance'
import { PageStack } from '@/components/portal/pages/module-page'
import { FinanceTop } from '@/components/portal/finance/top'
import { SettlementsView } from '@/components/portal/finance/settlements/settlements-view'
import { FinanceDevState, SettlementsEmpty, SettlementsSkeleton } from '@/components/portal/finance/states'

// /finance — Settlements tab (AR 2003:54 / EN 2011:5212; 768 2003:2775 / 2011:6476). settlementsTab(s) guards the tab
// (module hidden → Dashboard; receptionist → Invoices) and computes every number (D2–D7). `?all=1&page=` = «كل
// التسويات» (D22). No week with a session or a transfer yet → the drawn Empty state (2010:6349).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <FinanceTop />
            <SettlementsSkeleton />
          </>
        }
      >
        <Settlements searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Settlements({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const all = sp.all === '1'
  const data = await settlementsTab(s, { page: all ? sp.page : 1 })
  const org = await readCollection('org')
  const empty = data.allWeeks.total > 0 && [...data.weeks, ...data.allWeeks.rows].every((w) => w.sessions === 0 && !w.transfer) && data.kpis.held.count === 0
  return (
    <FinanceDevState kind="settlements">
      <FinanceTop />
      {empty ? <SettlementsEmpty /> : <SettlementsView data={data} methods={org?.paymentMethods} all={all} />}
    </FinanceDevState>
  )
}
