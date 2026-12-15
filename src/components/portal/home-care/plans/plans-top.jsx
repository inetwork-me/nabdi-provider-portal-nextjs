'use client'

// Care plans page tops (routes.js; compact page top, no title block):
//   PlansTop       tabs row (4 tabs by role) + «خطة جديدة» → New plan sheet (care-plans write; else disabled + tooltip).
//                  Below 1024 the primary is the round «+» Icon Button (aria-label = its label).
//   PlanDetailTop  crumbs «الرئيسية › الرعاية المنزلية › <patient>» + actions-only row: «وقّف الخطة» (timer-1) or, on a
//                  paused plan, «رجّع الخطة» (play) + «عدّل الخطة» (edit-2). Below 1024 (D10): the round edit button +
//                  a ⋯ menu holding Pause / Resume (Figma 768 draws only the edit button). Role- or status-blocked actions
//                  stay visible, disabled, with the reason as a tooltip.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { primaryRightmost } from '@/lib/reading-order'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions, TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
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
    </>
  )
}

/** Disabled with a reason: a focusable wrapper carries the tooltip (disabled buttons get no events). */
function Blocked({ reason, label, children }) {
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} data-disabled-reason={reason} className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {children}
      </span>
    </SimpleTooltip>
  )
}

/** Round icon primary for < 1024; the after: layer lifts the touch target to 44. */
function CompactPrimary({ action }) {
  const { label, icon, onClick, disabledReason } = action
  if (disabledReason) {
    return (
      <Blocked reason={disabledReason} label={label}>
        <Button size="icon" shape="round" disabled tabIndex={-1} aria-hidden="true">
          <Icon name={icon} size={16} />
        </Button>
      </Blocked>
    )
  }
  return (
    <SimpleTooltip label={label}>
      <Button size="icon" shape="round" aria-label={label} onClick={onClick} className="after:absolute after:-inset-1">
        <Icon name={icon} size={16} />
      </Button>
    </SimpleTooltip>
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
  const td = useTranslations('homeCare.plans.detail')
  const locale = useLocale()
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
  const more = td('more')
  const menu = (
    <ResponsiveMenu
      key="more"
      title={more}
      trigger={
        <Button variant="outline" size="icon" shape="round" aria-label={more} data-tour="page-secondary" className="after:absolute after:-inset-1">
          <Icon name="more" size={16} />
        </Button>
      }
      items={[{ key: secondary.icon, label: secondary.label, icon: secondary.icon, disabled: Boolean(secondary.disabledReason), onSelect: secondary.onClick }]}
    />
  )
  return (
    <>
      <PageCrumbs items={top.crumbs} />
      <div data-slot="tabs-row" className="flex min-w-0 items-center justify-end gap-4">
        <PageActions actions={{ secondary, primary }} collapse={false} className="max-lg:hidden" />
        <div className={cn('flex items-center gap-2 lg:hidden')}>{primaryRightmost([menu, <CompactPrimary key="primary" action={primary} />], locale)}</div>
      </div>
    </>
  )
}
