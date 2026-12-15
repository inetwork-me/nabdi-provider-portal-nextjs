import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { readCollection } from '@/lib/server/store'
import { helpPage } from '@/lib/server/help'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { StateSkeleton } from '@/components/portal/pages/states'
import { HelpView } from '@/components/portal/help/help-view'

// /help — Help centre (AR 2027:6668 / 768 2027:7307, EN 2031:24751 / 25574; map §2.3, §7.7). `?support=1` opens the
// Support dialog (Q39). The help articles (8, public content) ship with the page so chips / FAQ / topic lists open
// without a round trip; search goes through /api/help/search (searchArticles).
export default function Page() {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <RouteTop />
            <StateSkeleton kind="cards" />
          </>
        }
      >
        <Body />
      </Suspense>
    </PageStack>
  )
}

async function Body() {
  await connection()
  const s = await getSession()
  const [data, all] = await Promise.all([helpPage(s), readCollection('helpArticles')])
  const articles = Object.fromEntries(all.map((a) => [a.id, { id: a.id, topic: a.topic, readMin: a.readMin, title: a.title, lead: a.lead, steps: a.steps, note: a.note }]))
  return <HelpView data={data} articles={articles} support={{ branches: data.branches, branchId: data.branchId }} />
}
