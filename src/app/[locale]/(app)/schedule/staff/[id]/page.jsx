import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { readCollection } from '@/lib/server/store'
import { ModulePage, ModuleLoadingView } from '@/components/portal/pages/module-page'

// /schedule/staff/:id — Doctor schedule (2012:2994). Last crumb = the staff member's name («د. ريم الشهري»).
// cacheComponents: params + store are request data, read inside this page's own Suspense (instant navigation).
export default function Page({ params }) {
  return (
    <Suspense fallback={<ModuleLoadingView />}>
      <StaffSchedule params={params} />
    </Suspense>
  )
}

async function StaffSchedule({ params }) {
  await connection()
  const { locale, id } = await params
  const users = await readCollection('users')
  const user = users.find((u) => u.id === id)
  if (!user) notFound()
  return <ModulePage crumbLabel={user.name?.[locale] ?? id} />
}
