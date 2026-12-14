'use client'

// Finance page top for the 4 tabs (map §1.3, compact page top): crumbs «الرئيسية › المالية والتسويات» + the tabs row
// (tabs gated per role, routes.js) with the primary «حمّل كشف» (document-download) opening the Statement dialog
// (useStatementDialog, mounted by the finance layout). Below 1024 the primary is the round icon button (PageActions).
// No reports flow (receptionist) → the primary stays visible, disabled, with the tooltip (house rule). While the
// layout's provider isn't there yet (loading fallback) the primary renders plain disabled.
// Builder B: <FinanceTop /> on Invoices / Payments, or read useStatementDialog() yourself.
import { useTranslations } from 'next-intl'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { useStatementDialog } from './statement-dialog'

export function FinanceTop() {
  const t = useTranslations('finance')
  const top = useRouteTop()
  const stmt = useStatementDialog()
  const { counts } = usePageContext()
  const tabsDef = useVisibleTabs(top?.module ?? { tabs: [] })
  if (!top) return null
  const base = top.actions?.primary
  const primary = base && {
    ...base,
    href: undefined,
    onClick: () => stmt?.open(),
    disabled: !base.disabledReason && !stmt?.canDownload,
  }
  const tabs = tabsDef.map((x) => ({ value: x.value, label: t(x.label), href: x.href, count: x.count && counts?.[x.count] > 0 ? counts[x.count] : undefined }))
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <TabsRow tabs={tabs} value={top.route.tab} label={top.tabLabel} actions={primary ? { primary } : null} />
    </>
  )
}
