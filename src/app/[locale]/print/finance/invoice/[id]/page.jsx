import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { getSession } from '@/lib/server/session'
import { canReadFinance, invoiceDetail } from '@/lib/server/finance'
import { can } from '@/lib/domain/roles'
import { InvoiceDocument } from '@/components/portal/finance/invoices/invoice-document'
import { PrintToolbar } from '@/components/portal/finance/invoices/print-toolbar'
import { patientSexer } from '@/components/portal/finance/invoices/server'

// /<locale>/print/finance/invoice/<id> — the simplified tax invoice on A4 (D16; ZATCA layout, QR placeholder), opened in
// a new tab by «اطبع» / «حمّل PDF» / Printed; the browser prints or saves it as PDF. Same document as the Invoice detail
// card (seller = org, D8; credit notes, D10). Answers 404 like the API (no redirect into the shell).
export default async function Page({ params }) {
  const { id } = await params
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'invoices')) notFound()
  const [data, withSex] = await Promise.all([invoiceDetail(s, decodeURIComponent(id)), patientSexer()])
  if (!data) notFound()
  const branch = (s.branches ?? []).find((b) => b.id === data.invoice.branchId)
  return (
    <article data-print="invoice" data-id={data.invoice.id}>
      <Suspense fallback={null}>
        <PrintToolbar />
      </Suspense>
      <InvoiceDocument detail={{ ...data, patient: withSex(data.patient) }} branchName={branch?.name ?? null} className="border-0 shadow-none print:p-0" />
    </article>
  )
}
