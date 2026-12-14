'use client'

// Page top of builder A's Schedule tabs: the Wave 1 route top (crumbs + tabs row + page actions from routes.js), with
// the page actions wired to this page's state (Save changes submits the form, Add shift opens the sheet …).
// Role gating stays the route's: a role without the flow keeps the button visible, disabled, with the tooltip.
// overrides = { primary: { onClick, loading, disabled }, secondary: { … } }.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'

export function ScheduleTop({ overrides = {} }) {
  const top = useRouteTop()
  const t = useTranslations()
  const visible = useVisibleTabs(top?.module)
  if (!top) return null
  const { route, module: mod, crumbs, tabLabel } = top
  const tabs = visible.map((tab) => ({ value: tab.value, label: t(`${mod.ns}.${tab.label}`), href: tab.href }))
  const merge = (key) => {
    const base = top.actions?.[key]
    if (!base) return undefined
    if (base.disabledReason || !overrides[key]) return base
    return { ...base, ...overrides[key] }
  }
  const actions = top.actions && { export: top.actions.export, secondary: merge('secondary'), primary: merge('primary') }
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow tabs={tabs} value={route.tab} label={tabLabel} actions={actions} />
    </>
  )
}
