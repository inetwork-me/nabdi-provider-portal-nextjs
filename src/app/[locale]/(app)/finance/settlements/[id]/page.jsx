import { Suspense } from 'react'
import { getTranslations } from 'next-intl/server'
import { formatHijri } from '@/lib/dates'
import { ModulePage, ModuleLoadingView } from '@/components/portal/pages/module-page'

// /finance/settlements/:id — Settlement detail (2007:2914). Last crumb «تسوية 26 جمادى الآخرة» / Settlement 26 Jumada II:
// a settlement id that is its week's start date (ISO) is shown as the Hijri day; any other id as it is.
// cacheComponents: params are request data, read inside this page's own Suspense.
export default function Page({ params }) {
  return (
    <Suspense fallback={<ModuleLoadingView />}>
      <Settlement params={params} />
    </Suspense>
  )
}

async function Settlement({ params }) {
  const { locale, id } = await params
  const t = await getTranslations({ locale, namespace: 'finance' })
  const date = /^\d{4}-\d{2}-\d{2}$/.test(id) ? formatHijri(id, locale, { year: false }) : null
  return <ModulePage crumbLabel={date ? t('crumbs.settlement', { date }) : id} />
}
