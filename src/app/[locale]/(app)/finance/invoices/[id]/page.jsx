import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { invoiceDetail } from '@/lib/server/finance'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { InvoiceDetailView } from '@/components/portal/finance/invoices/detail-view'
import { InvoiceDetailSkeleton } from '@/components/portal/finance/invoices/skeletons'
import { patientSexer } from '@/components/portal/finance/invoices/server'

// /finance/invoices/:id — Invoice detail (AR 2008:3537 / EN 2011:13956; 768 2008:4197 / 2011:14711). Crumb = the
// invoice number (LTR). invoiceDetail guards the tab (module hidden → Dashboard); another branch's invoice → 404.
// Seller identity = org (D8); issuer line = org name · the invoice's branch.
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <InvoiceDetailSkeleton />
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
  const { id } = await params
  const s = await getSession()
  const [detail, withSex] = await Promise.all([invoiceDetail(s, decodeURIComponent(id)), patientSexer()])
  if (!detail) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'invoice', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const branch = (s.branches ?? []).find((b) => b.id === detail.invoice.branchId)
  return <InvoiceDetailView detail={{ ...detail, patient: withSex(detail.patient) }} branchName={branch?.name ?? null} />
}
