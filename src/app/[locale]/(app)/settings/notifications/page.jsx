import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { prefsPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SectionDevState, SectionHead, SectionSkeleton } from '@/components/portal/settings/contract/section-frame'
import { PrefsView, ScopeToggle } from '@/components/portal/settings/prefs/prefs-view'

// /settings/notifications — Notification settings (AR 2025:4511 / EN 2031:19212). Every role edits their own
// («إشعاراتي»); `?scope=facility` = the facility defaults, admin on every branch only (Q24, Q28).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense
        fallback={
          <>
            <SectionHead section="notifications" />
            <SectionSkeleton section="notifications" />
          </>
        }
      >
        <Body searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Body({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const data = await prefsPage(s, { scope: sp.scope === 'facility' ? 'facility' : 'mine' })
  const show = data.canFacility ? 'full' : s.role === 'admin' ? 'disabled' : 'none'
  return (
    <>
      <SectionHead section="notifications" actions={<ScopeToggle scope={data.scope} show={show} />} />
      <SectionDevState section="notifications">
        <PrefsView data={data} />
      </SectionDevState>
    </>
  )
}
