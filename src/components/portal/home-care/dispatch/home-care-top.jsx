'use client'

// Home care page top for the Daily dispatch and Visits tabs (map §1.1, routes.js): Wave 1 crumbs «الرئيسية › الرعاية
// المنزلية» + the tabs row (tabs gated per role) with this module's actions wired:
//   «وزّع تلقائي» (magic-star, flow dispatch) → Auto-assign dialog; disabled + tooltip «ما فيه زيارات تنتظر التوزيع.»
//   when nothing awaits today (D15); plain disabled while loading / on error. Hidden for field users (map §9).
//   «صدّر» (Visits, Outline, flow track-visit full) → CSV download at once + toast exported (lead: replaces the drawn
//   «نجهّز الملف»). Hidden for field users.
// Below 1024 (v1.1 #9): PageActions renders the round primary + the shared ⋯ «المزيد» menu holding «صدّر».
// v1.1 #10: while Home care is «closing down» the Warning Alert sits right after the Tabs row (2046:11104), and
// «وزّع تلقائي» stays enabled (lead decision 5: assigning open visits is allowed, only creating is blocked).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { tabsFor, useRouteTop } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { HomeCareClosingAlert } from '@/components/portal/home-care/shared/closing-alert'
import { useHomeCareDispatch } from './provider'
import { downloadHref } from '@/lib/client/download'

const download = downloadHref

/**
 * autoAssign: 'ready' | 'none' (nothing awaits → tooltip) | 'disabled' (loading / error) | 'hidden' (field users).
 * exportHref + exportCount: the Visits CSV of the current filters (omit to hide «صدّر»).
 */
export function HomeCareTop({ autoAssign = 'disabled', exportHref, exportCount = 0 }) {
  const t = useTranslations('homeCare')
  const { role } = usePageContext()
  const hc = useHomeCareDispatch()
  const top = useRouteTop()
  if (!top) return null
  const { route, module: mod, crumbs, actions: base, tabLabel } = top

  const tabs = tabsFor(mod, role).map((x) => ({ value: x.value, label: t(x.label), href: x.href }))

  let primary
  if (base?.primary && autoAssign !== 'hidden') {
    // The route spec marks auto-assign as a create (closingTip); decision 5 keeps it enabled while closing down.
    const closingOnly = base.primary.disabledReason === t('closingTip')
    primary = { ...base.primary, href: undefined, onClick: () => hc?.openAuto(), disabledReason: closingOnly ? undefined : base.primary.disabledReason }
    if (!primary.disabledReason) {
      if (autoAssign === 'none') primary.disabledReason = t('errors.nothingToAssign')
      else if (autoAssign !== 'ready' || !hc) primary.disabled = true
    }
  }
  let exp
  if (base?.export && exportHref) {
    exp = {
      ...base.export,
      href: undefined,
      onClick: () => {
        download(exportHref)
        notify.success(t('toasts.exported'), { description: t('toasts.exportedDesc', { count: String(exportCount) }) })
      },
    }
  }

  const actions = primary || exp ? { export: exp, primary } : null

  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow tabs={tabs} value={route.tab} label={tabLabel} actions={actions} />
      <HomeCareClosingAlert />
    </>
  )
}
