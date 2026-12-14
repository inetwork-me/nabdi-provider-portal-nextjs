import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { financeRights, invoicesPage } from '@/lib/server/finance'
import { PageStack } from '@/components/portal/pages/module-page'
import { FinanceTop } from '@/components/portal/finance/top'
import { InvoiceOverlaysProvider } from '@/components/portal/finance/invoices/overlays'
import { InvoicesView } from '@/components/portal/finance/invoices/invoices-view'
import { InvoicesSkeleton } from '@/components/portal/finance/invoices/skeletons'
import { parseInvoicesParams } from '@/components/portal/finance/invoices/params'
import { patientSexer } from '@/components/portal/finance/invoices/server'

// /finance/invoices — Invoices tab (AR 2004:1047 / EN 2011:7350; 768 2004:2340 / 2011:8414). Filters in the URL
// (?q=&range=&status=&method=&page=); invoicesPage guards the tab (receptionist: Invoices only) and pages (10).
// Row send / ⋯ menu / Refund overlays live in InvoiceOverlaysProvider.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <FinanceTop />
      <Suspense fallback={<InvoicesSkeleton />}>
        <Invoices searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Invoices({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const filters = parseInvoicesParams(sp)
  const [data, withSex] = await Promise.all([invoicesPage(s, filters), patientSexer()])
  const rights = financeRights(s)
  const rows = data.rows.map((r) => ({ ...r, patient: withSex(r.patient) }))
  return (
    <InvoiceOverlaysProvider>
      <InvoicesView data={{ ...data, rows }} filters={{ ...filters, page: data.page }} rights={{ refund: rights.refund, send: rights.invoices }} />
    </InvoiceOverlaysProvider>
  )
}
