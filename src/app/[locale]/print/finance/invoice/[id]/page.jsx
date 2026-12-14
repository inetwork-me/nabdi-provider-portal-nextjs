import { notFound } from 'next/navigation'
import { getSession } from '@/lib/server/session'
import { canReadFinance, invoiceDetail } from '@/lib/server/finance'
import { can } from '@/lib/domain/roles'

// /<locale>/print/finance/invoice/<id> — the simplified tax invoice (ZATCA layout, QR placeholder) for print / PDF
// (D16). Skeleton: builder B renders the A4 invoice document (seller D8, lines, VAT, credit notes, QR placeholder).
export default async function Page({ params }) {
  const { id } = await params
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'invoices')) notFound()
  const data = await invoiceDetail(s, id)
  if (!data) notFound()
  return (
    <article data-print="invoice" data-id={data.invoice.id}>
      <h1 className="text-lg font-semibold">
        <bdi>{data.invoice.id}</bdi>
      </h1>
    </article>
  )
}
