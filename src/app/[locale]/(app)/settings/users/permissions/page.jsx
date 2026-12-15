import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { permissionsPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'
import { SettingsSkeleton } from '@/components/portal/settings/facility/section-head'
import { PermissionsView } from '@/components/portal/settings/permissions/permissions-view'

// /settings/users/permissions — Permissions by role (AR 2023:3663 / 768 2023:4425 · EN 2031:14833 / 2031:15835; map §2
// Pass A, §7.4, D4). The nav keeps «المستخدمون والصلاحيات» active; crumbs add «› الصلاحيات».
export default function Page({ params }) {
  return (
    <SectionGate section="users" params={params}>
      <PageStack>
        <RouteTop />
        <Suspense fallback={<SettingsSkeleton kind="table" />}>
          <Body />
        </Suspense>
      </PageStack>
    </SectionGate>
  )
}

async function Body() {
  await connection()
  const s = await getSession()
  return <PermissionsView data={await permissionsPage(s)} />
}
