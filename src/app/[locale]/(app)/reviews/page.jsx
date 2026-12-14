import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { reviewsPage } from '@/lib/server/reviews'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { reviewExtras } from '@/components/portal/reviews/list/extras'
import { parseReviewParams } from '@/components/portal/reviews/list/params'
import { ReviewsView } from '@/components/portal/reviews/list/reviews-view'

// /reviews — All · Awaiting reply (?tab=awaiting) · Reported (?tab=reported); no page actions (AR 2012:54 / 2013:1096 /
// 2014:2216, EN 2017:3234 / 5606 / 6962; map §2.4). Filters live in the URL (?q=&rating=&practitioner=&sort=&limit=);
// reviewsPage filters on the server and redirects a refused tab (doctor → no Reported) or a hidden module.
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<StateSkeleton kind="reviews" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Body({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const filters = parseReviewParams(sp)
  const data = await reviewsPage(s, filters)
  const extras = await reviewExtras(data.rows)
  return <ReviewsView data={data} filters={filters} org={s.org?.name} extras={extras} />
}
