import { Suspense } from 'react'
import { connection } from 'next/server'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { getSession } from '@/lib/server/session'
import { readCollection } from '@/lib/server/store'
import { settlementDetail } from '@/lib/server/finance'
import { formatHijri } from '@/lib/dates'
import { PageStack } from '@/components/portal/pages/module-page'
import { SettlementDetailProvider, SettlementDetailTop } from '@/components/portal/finance/settlements/detail-top'
import { SettlementDetailView } from '@/components/portal/finance/settlements/detail-view'
import { SettlementDetailSkeleton } from '@/components/portal/finance/states'

// /finance/settlements/:id — Settlement detail (AR 2007:2914 / EN 2011:12310; 768 2007:3697 / 2011:13225). id = the
// week's Sunday (ISO, D22); last crumb «تسوية 26 جمادى الآخرة» / "Settlement 26 Jumada II". settlementDetail guards the
// tab (receptionist → Invoices) and answers null for an unknown week → 404. `?page=` pages the sessions (8 a page).
export default function Page({ params, searchParams }) {
  return (
    <PageStack>
      <Suspense
        fallback={
          <>
            <SettlementDetailTop />
            <SettlementDetailSkeleton />
          </>
        }
      >
        <Detail params={params} searchParams={searchParams} />
      </Suspense>
    </PageStack>
  )
}

async function Detail({ params, searchParams }) {
  await connection()
  const [{ locale, id }, sp, s] = await Promise.all([params, searchParams, getSession()])
  const week = decodeURIComponent(id)
  const data = await settlementDetail(s, week, { page: sp.page })
  if (!data) notFound()
  const t = await getTranslations({ locale, namespace: 'finance' })
  const org = await readCollection('org')
  const crumbLabel = t('crumbs.settlement', { date: formatHijri(week, locale, { year: false }) })
  return (
    <SettlementDetailProvider week={data.week} crumbLabel={crumbLabel}>
      <SettlementDetailTop />
      <SettlementDetailView data={data} commission={org?.commission} />
    </SettlementDetailProvider>
  )
}
