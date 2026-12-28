import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { redirect } from '@/i18n/navigation'
import { hiddenRecord } from '@/lib/server/record-scope'
import { RecordElsewhere } from '@/components/portal/pages/record-elsewhere'
import { getSession } from '@/lib/server/session'
import { cashReceiversFor, nowOf, payFor } from '@/lib/server/bookings'
import { access } from '@/lib/domain/roles'
import { ModuleLoadingView } from '@/components/portal/pages/module-page'
import { PayView } from '@/components/portal/bookings/case/pay-view'

// /bookings/cases/:id/pay — Pay at clinic (37:20988; code expired 38:20845). Unknown case → not found.
// Flow pay-at-clinic only (admin, receptionist, accountant); others or an empty plan → back to the case.
// A paid case stays here for one render: the view toasts «دفع المريض» (polling) and goes back to the case itself.
export default function Page({ params }) {
  return (
    <Suspense fallback={<ModuleLoadingView />}>
      <PayPage params={params} />
    </Suspense>
  )
}

async function PayPage({ params }) {
  await connection()
  const { locale, id } = await params
  const s = await getSession()
  const data = await payFor(s, decodeURIComponent(id))
  if (!data) {
    // Out of the working branch / the role's view → open its branch or «ما عندك صلاحية»; unknown id → 404.
    const hidden = await hiddenRecord(s, 'case', decodeURIComponent(id))
    if (!hidden) notFound()
    return <RecordElsewhere {...hidden} />
  }
  const c = data.case
  if (access(s.role, 'pay-at-clinic') !== 'full' || (c.status !== 'paid' && c.lines.length === 0)) {
    redirect({ href: `/bookings/cases/${c.id}`, locale })
  }
  const receivers = await cashReceiversFor(s)
  return <PayView data={data} serverNow={nowOf(s)} receivers={receivers} userId={s.user?.id} />
}
