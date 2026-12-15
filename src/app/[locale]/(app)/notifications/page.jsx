import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { notificationsPage } from '@/lib/server/notifications'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { NotificationsView } from '@/components/portal/notifications/notifications-view'

// /notifications — All · Unread (?tab=unread) (AR 2026:5575 / 2026:6667, EN 2031:22097 / 2031:23523; Empty 2029:10414;
// map §2.3, §7.6). Rows are this user's visible notifications, grouped by Riyadh day on the server (notificationsPage).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <StateSkeleton kind="rows" />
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
  const data = await notificationsPage(s, { tab: sp?.tab === 'unread' ? 'unread' : 'all' })
  return <NotificationsView data={data} />
}
