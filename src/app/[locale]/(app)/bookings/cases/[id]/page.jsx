import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { caseById, cashReceiversFor, servicesFor } from '@/lib/server/bookings'
import { ModuleLoadingView } from '@/components/portal/pages/module-page'
import { CaseView } from '@/components/portal/bookings/case/case-view'

// /bookings/cases/:id — Case (draft 37:17795, empty plan 38:20388, plan sent 37:19927, paid = composed).
// cacheComponents: params + store are request data, read inside this page's own Suspense. Unknown case → not found.
export default function Page({ params }) {
  return (
    <Suspense fallback={<ModuleLoadingView />}>
      <CasePage params={params} />
    </Suspense>
  )
}

async function CasePage({ params }) {
  await connection()
  const { id } = await params
  const s = await getSession()
  const c = await caseById(s, decodeURIComponent(id))
  if (!c) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'case', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const [services, receivers] = await Promise.all([servicesFor(s), cashReceiversFor(s)])
  return <CaseView c={c} services={services} receivers={receivers} role={s.role} />
}
