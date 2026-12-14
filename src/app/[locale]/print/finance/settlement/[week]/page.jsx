import { notFound } from 'next/navigation'
import { getSession } from '@/lib/server/session'
import { canReadFinance, settlementDetail } from '@/lib/server/finance'
import { can } from '@/lib/domain/roles'

// /<locale>/print/finance/settlement/<week> — weekly settlement PDF (D16). Skeleton: builder A renders the A4 sheet
// (seller + bank, week totals, net breakdown, every line — all pages, transfer). Data: settlementDetail(s, week, { page })
// per page or statementData(s, { type: 'weekly', from: week, to: end }).
export default async function Page({ params }) {
  const { week } = await params
  const s = await getSession()
  if (!canReadFinance(s) || !can(s.role, 'settlement')) notFound()
  const data = await settlementDetail(s, week)
  if (!data) notFound()
  return (
    <article data-print="settlement" data-week={data.week.week}>
      <h1 className="text-lg font-semibold">{data.week.week}</h1>
    </article>
  )
}
