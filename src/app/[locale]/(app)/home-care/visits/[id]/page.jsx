import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { getSession } from '@/lib/server/session'
import { visitDetail } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VisitDetailSkeleton, VisitDetailView } from '@/components/portal/home-care/visit/detail-view'

// /home-care/visits/:id — Visit detail (AR 2027:2910 / EN 2037:12389; 768 2027:3486 / 2037:13155). Crumb = the visit id
// (LTR). Reads inside Suspense; the fallback keeps the Wave 1 top while the visit loads. visitDetail guards the module /
// tab (field users: their own visits only; another branch's or someone else's visit → 404).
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
  if (!detail) notFound()
  return <VisitDetailView detail={detail} />
}
