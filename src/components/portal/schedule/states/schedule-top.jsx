'use client'

// Schedule page top with live actions (Wave 3 builder B): the Wave 1 route top (routes.js crumbs + tabs row) whose
// page actions open this page's dialogs instead of the Wave 1 «قريب» toast. Used by Leave & holidays, the Doctor
// schedule and the Schedule state views.
//   <ScheduleTop actions={{ secondary: { label, icon, onClick, disabledReason }, primary: {…} }} crumbLabel="د. ريم" />
//   actions omitted → the routes.js actions (as RouteTop). primaryOnly / disabled: the state frames (Loading / Error)
//   show only the primary, disabled while there is no data (WAVE3_MAP §4: «احفظ التغييرات» disabled in Error).
import { useTranslations } from 'next-intl'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'

export function ScheduleTop({ actions: own, crumbLabel, primaryOnly = false, disabled = false }) {
  const t = useTranslations('schedule')
  const top = useRouteTop({ crumbLabel })
  const visible = useVisibleTabs(top?.module)
  if (!top) return null
  const { route, module: mod, crumbs, tabLabel } = top
  let actions = own ?? top.actions
  if (actions && primaryOnly) actions = { primary: actions.primary }
  if (actions && disabled) {
    actions = Object.fromEntries(Object.entries(actions).map(([k, a]) => [k, a && { ...a, href: undefined, onClick: undefined, disabled: true }]))
  }
  const tabs = route.tab && mod.tabs ? visible.map((x) => ({ value: x.value, label: t(x.label), href: x.href })) : null
  return (
    <>
      <PageCrumbs items={crumbs} />
      {tabs ? <TabsRow tabs={tabs} value={route.tab} label={tabLabel} actions={actions} /> : <TabsRow actions={actions} />}
    </>
  )
}
