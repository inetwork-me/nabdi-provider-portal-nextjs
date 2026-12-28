import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { readCollection } from '@/lib/server/store'
import { visitDetail } from '@/lib/server/homecare'
import { moneyOf, visitOptionCtx } from '@/lib/server/time-offer-actions'
import { checkVisitOption } from '@/lib/domain/time-offer'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VisitDetailSkeleton, VisitDetailView } from '@/components/portal/home-care/visit/detail-view'

// /home-care/visits/:id — Visit detail (AR 2027:2910 / EN 2037:12389; 768 2027:3486 / 2037:13155). Crumb = the visit id
// (LTR). Reads inside Suspense; the fallback keeps the Wave 1 top while the visit loads. visitDetail guards the module /
// tab (field users: their own visits only; another branch's or someone else's visit → 404).
// v1.3 (brief §7.5): `offer` = the visit's timeOffer as the waiting card (B 2092:20070) and the cancelled-after card
// (Amal NB-HV-4863) show it — held times with practitioner names + live coverage, money facts, actor names — and `now`
// (demo clock) for «اليوم» / the countdown. Read here (after visitDetail's guard) because visitDetail doesn't carry it.
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <VisitDetailSkeleton />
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
  const detail = await visitDetail(s, decodeURIComponent(id))
  if (!detail) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'visit', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const now = nowFor(s.settings)
  const offer = await offerView(detail.visit.id, now)
  return <VisitDetailView detail={{ ...detail, offer, now }} />
}

const slim = (p) => (p ? { id: p.id, name: p.name, sex: p.sex } : null)

/** The visit's offer for the page, or null (no offer ever sent). */
async function offerView(id, now) {
  const [visits, practitioners, users] = await Promise.all([readCollection('visits'), readCollection('practitioners'), readCollection('users')])
  const v = visits.find((x) => x.id === id)
  const o = v?.timeOffer
  const actors = {}
  for (const a of v?.activity ?? []) {
    const u = a.by && users.find((x) => x.id === a.by)
    if (u) actors[u.id] = u.name
  }
  if (!o) return Object.keys(actors).length ? { actors } : null
  const open = o.status === 'open'
  const ctx = open ? await visitOptionCtx(now) : null
  const times = o.times.map((t) => {
    const cov = ctx ? checkVisitOption(v, t, ctx, { accept: true }) : null
    return { ...t, practitioner: slim(practitioners.find((p) => p.id === t.practitionerId)), coverage: cov ? { state: cov.coverage, lateMin: cov.lateMin } : null }
  })
  const money = open ? await moneyOf('visit', v) : { paidOnline: Boolean(v.refund?.amountHalalas), amountHalalas: v.refund?.amountHalalas ?? 0, method: null }
  const payments = !open && v.refund ? await readCollection('payments') : []
  if (!open) money.method = payments.find((p) => p.visitId === v.id)?.method ?? v.refund?.method ?? null
  return {
    id: o.id, status: o.status, createdAt: o.createdAt, createdBy: o.createdBy, deadline: o.deadline, note: o.note, reason: o.reason,
    refundDestination: o.refundDestination, answeredAt: o.answeredAt, answer: o.answer, times, money, actors,
    refund: v.refund ?? null,
  }
}
