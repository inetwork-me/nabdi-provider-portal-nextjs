import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { statementsTab } from '@/lib/server/finance'
import { hijriMonthRange, previousHijriMonth } from '@/lib/domain/finance'
import { riyadhDate } from '@/lib/domain/settlement'
import { toHijri } from '@/lib/dates'
import { PageStack } from '@/components/portal/pages/module-page'
import { FinanceTop } from '@/components/portal/finance/top'
import { StatementsView } from '@/components/portal/finance/statements/statements-view'
import { FinanceDevState, StatementsSkeleton } from '@/components/portal/finance/states'

// /finance/statements — Statements & reports tab (AR 2006:2331 / EN 2011:10788; 768 2006:3028 / 2011:11616).
// statementsTab(s, { from, to }) guards the tab (no reports flow → first allowed tab) and computes the revenue charts
// for the chosen Hijri month (?month=YYYY-MM, D6: this month + the 5 before; default the last closed month as drawn).
const key = ({ y, m }) => `${y}-${String(m).padStart(2, '0')}`
function monthsBack(today, n) {
  const h = toHijri(today)
  const out = []
  let y = h.year
  let m = h.month
  for (let i = 0; i < n; i++) {
    out.push({ key: key({ y, m }), y, m })
    if (m === 1) {
      y -= 1
      m = 12
    } else m -= 1
  }
  return out
}

export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <FinanceTop />
            <StatementsSkeleton />
          </>
        }
      >
        <Statements searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Statements({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const today = riyadhDate(nowFor(s.settings))
  const months = monthsBack(today, 6)
  const chosen = months.find((m) => m.key === sp.month) ?? months.find((m) => m.key === key(previousHijriMonth(today)))
  const range = hijriMonthRange(chosen.y, chosen.m)
  const data = await statementsTab(s, { from: range.from, to: range.to < today ? range.to : today })
  return (
    <FinanceDevState kind="statements">
      <FinanceTop />
      <StatementsView data={data} months={months} month={chosen.key} />
    </FinanceDevState>
  )
}
