import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { getLocale } from 'next-intl/server'
import { pick } from '@/lib/format'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { formOptions, planDetail } from '@/lib/server/homecare'
import { PageStack } from '@/components/portal/pages/module-page'
import { PlansProvider } from '@/components/portal/home-care/plans/overlays'
import { PlanDetailTop } from '@/components/portal/home-care/plans/plans-top'
import { PlanDetailView } from '@/components/portal/home-care/plans/plan-detail-view'
import { PlanDetailSkeleton } from '@/components/portal/home-care/plans/skeletons'

// /home-care/plans/:id — Care plan detail (AR 2028:3478 / EN 2037:13779; 768 2028:4166 / 2037:14629). Crumb = the
// patient's name; actions-only row (Pause / Resume + Edit). Unknown id or out of scope → notFound().
export default function Page({ params }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <PlanDetailTop />
            <PlanDetailSkeleton />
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
  const [{ id }, s, locale] = await Promise.all([params, getSession(), getLocale()])
  const detail = await planDetail(s, decodeURIComponent(id))
  if (!detail) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'plan', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const options = await formOptions(s)
  return (
    <PlansProvider options={options} canCreate={detail.rights.edit}>
      <PlanDetailTop detail={detail} crumbLabel={pick(detail.patient?.name, locale)} />
      <PlanDetailView detail={detail} today={options.today} />
    </PlansProvider>
  )
}
