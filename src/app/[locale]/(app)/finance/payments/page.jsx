import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { financeRights, paymentsTab } from '@/lib/server/finance'
import { LIST_RANGES } from '@/lib/domain/finance'
import { PageStack } from '@/components/portal/pages/module-page'
import { FinanceTop } from '@/components/portal/finance/top'
import { PaymentsView } from '@/components/portal/finance/payments/payments-view'
import { PaymentsSkeleton } from '@/components/portal/finance/invoices/skeletons'
import { patientSexer, paymentInstalments } from '@/components/portal/finance/invoices/server'

// /finance/payments — Payments & refunds tab (AR 2005:1765 / EN 2011:9194; 768 2005:2513 / 2011:10085). Refund requests
// (approve / decline) + payment transactions (?range= 7d default as drawn, ?page=). paymentsTab guards the tab
// (refund flow: admin / accountant; receptionist → Invoices).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <FinanceTop />
      <Suspense fallback={<PaymentsSkeleton />}>
        <Payments searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

async function Payments({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const range = LIST_RANGES.includes(one(sp.range)) ? one(sp.range) : '7d'
  const page = Math.max(1, Math.floor(Number(one(sp.page)) || 1))
  const [data, withSex, instalments] = await Promise.all([paymentsTab(s, { range, page }), patientSexer(), paymentInstalments()])
  const view = {
    ...data,
    requests: data.requests.map((r) => ({ ...r, patient: withSex(r.patient) })),
    transactions: { ...data.transactions, rows: data.transactions.rows.map((r) => ({ ...r, instalments: r.kind === 'payment' ? instalments(r.id) : null })) },
  }
  return <PaymentsView data={view} rights={financeRights(s)} />
}
