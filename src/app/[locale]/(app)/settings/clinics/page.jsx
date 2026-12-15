import { Suspense } from 'react'
import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { clinicsPage } from '@/lib/server/settings'
import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { SettingsSkeleton } from '@/components/portal/settings/facility/section-head'
import { ClinicsView } from '@/components/portal/settings/clinics/clinics-view'

// /settings/clinics — Clinics & specialties (AR 2020:1902 / 768 2020:2483 · EN 2031:11630 / 2031:12427; map §2 Pass A,
// §7.8, Q12, Q14). Filters in the URL: ?branch= (default the working branch) &status=all|visible|hidden &all=1 (show
// every row; the first 8 otherwise, as drawn).
export default function Page({ searchParams }) {
  return (
    <PageStack>
      <RouteTop />
      <Suspense fallback={<SettingsSkeleton kind="table" />}>
        <Body searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

const one = (v) => (Array.isArray(v) ? v[0] : v) ?? ''

async function Body({ searchParams }) {
  await connection()
  const [s, sp] = await Promise.all([getSession(), searchParams])
  const all = one(sp.all) === '1'
  const data = await clinicsPage(s, { branch: one(sp.branch) || null, status: one(sp.status) || 'all', all })
  return <ClinicsView data={{ ...data, all }} />
}
