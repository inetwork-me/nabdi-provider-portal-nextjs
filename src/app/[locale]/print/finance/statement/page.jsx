import { notFound } from 'next/navigation'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { statementData } from '@/lib/server/finance'
import { STATEMENT_TYPE, rangeError, statementRange } from '@/lib/domain/finance'

// /<locale>/print/finance/statement?type&from&to&branch — statement PDFs (D16): the GET statement route redirects here
// for format=pdf. Skeleton: builder A renders each type's A4 sheet from statementData (see docs/WAVE5_PLUMBING.md §3).
export default async function Page({ searchParams }) {
  const sp = await searchParams
  const s = await getSession()
  const type = String(sp.type ?? '')
  if (!STATEMENT_TYPE[type]?.formats.includes('pdf')) notFound()
  const today = nowFor(s.settings).slice(0, 10)
  const def = statementRange(type, today)
  const from = sp.from ?? def.from
  const to = sp.to ?? def.to
  if (rangeError(from, to, today)) notFound()
  const data = await statementData(s, { type, from, to, branch: sp.branch ?? 'all' })
  if (!data) notFound()
  return (
    <article data-print="statement" data-type={type}>
      <h1 className="text-lg font-semibold">
        <bdi>{`${from} – ${to}`}</bdi>
      </h1>
    </article>
  )
}
