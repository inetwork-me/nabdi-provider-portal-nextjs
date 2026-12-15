'use client'

// Care plans page tops (routes.js; compact page top, no title block):
//   PlansTop       tabs row (4 tabs by role) + «خطة جديدة» → New plan sheet (care-plans write; else disabled + tooltip).
//                  Below 1024 the primary is the round «+» Icon Button (aria-label = its label).
//   PlanDetailTop  crumbs «الرئيسية › الرعاية المنزلية › <patient>» + actions-only row: «وقّف الخطة» (timer-1) or, on a
//                  paused plan, «رجّع الخطة» (play) + «عدّل الخطة» (edit-2). Below 1024 (v1.1 #9, B 2028:4166 ⋯ 2044:10641
//                  → menu 2044:10616): PageActions' round edit button + the shared ⋯ «المزيد» holding Pause / Resume.
//                  Role- or status-blocked actions stay visible, disabled, with the reason as a tooltip.
// v1.1 #10: PlansTop shows the «closing down» Warning Alert after the Tabs row (2046:10638 / 768 2046:10880).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions, TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { HomeCareClosingAlert } from '@/components/portal/home-care/shared/closing-alert'
import { usePlans } from './overlays'

/** Tabs row of the Care plans tab. */
export function PlansTop() {
  const t = useTranslations('homeCare')
  const tc = useTranslations('common.errors')
  const plans = usePlans()
  const top = useRouteTop()
  const { counts } = usePageContext()
  const tabsDef = useVisibleTabs(top?.module ?? { tabs: [] })
  if (!top) return null
  const { route, crumbs, actions: base, tabLabel } = top
  const actions = base?.primary
    ? { primary: { ...base.primary, href: undefined, onClick: () => plans.openNew(), disabledReason: base.primary.disabledReason ?? (plans.canCreate ? undefined : tc('forbidden')) } }
    : null
  const tabs = tabsDef.map((x) => ({ value: x.value, label: t(x.label), href: x.href, count: x.count && counts?.[x.count] > 0 ? counts[x.count] : undefined }))
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow tabs={tabs} value={route.tab} label={tabLabel} actions={actions} />
      <HomeCareClosingAlert />
    </>
  )
}

/** reasons: planDetail().reasons ('role' | 'status' | null) → tooltip text. */
function useReason(status) {
  const tc = useTranslations('common.errors')
  const tr = useTranslations('homeCare.plans.detail.reasons')
  return (why) => (!why ? undefined : why === 'role' ? tc('forbidden') : status === 'done' ? tr('done') : tr('paused'))
}

/** detail: planDetail(). Without it (loading fallback) the drawn actions render inert. */
export function PlanDetailTop({ detail, crumbLabel }) {
  const t = useTranslations('homeCare')
  const plans = usePlans()
  const top = useRouteTop({ crumbLabel })
  const reason = useReason(detail?.plan?.status)
  if (!top) return null
  const paused = detail?.plan?.status === 'paused'
  const r = detail?.reasons ?? {}
  const secondary = paused
    ? { label: t('actions.resumePlan'), icon: 'play', onClick: () => plans.resume(detail), disabledReason: reason(r.resume) }
    : { label: t('actions.pausePlan'), icon: 'timer-1', onClick: () => detail && plans.openPause(detail), disabledReason: reason(r.pause) }
  const primary = { label: t('actions.editPlan'), icon: 'edit-2', onClick: () => detail && plans.openEdit(detail), disabledReason: reason(r.edit) }
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <div data-slot="tabs-row" className="flex min-w-0 items-center justify-end gap-4">
        <PageActions actions={{ secondary, primary }} />
      </div>
    </>
  )
}
