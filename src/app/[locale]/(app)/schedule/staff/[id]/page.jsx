import { notFound } from 'next/navigation'
import { readCollection } from '@/lib/server/store'
import { ModulePage } from '@/components/portal/pages/module-page'

// /schedule/staff/:id — Doctor schedule (2012:2994). Last crumb = the staff member's name («د. ريم الشهري»).
// Rendered inside the module layout's Suspense (params + store are request data).
export default async function Page({ params }) {
  const { locale, id } = await params
  const users = await readCollection('users')
  const user = users.find((u) => u.id === id)
  if (!user) notFound()
  return <ModulePage crumbLabel={user.name?.[locale] ?? id} />
}
