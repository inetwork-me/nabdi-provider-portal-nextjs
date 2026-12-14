'use client'

// Home care page top for the Daily dispatch and Visits tabs (map §1.1, routes.js): Wave 1 crumbs «الرئيسية › الرعاية
// المنزلية» + the tabs row (tabs gated per role) with this module's actions wired:
//   «وزّع تلقائي» (magic-star, flow dispatch) → Auto-assign dialog; disabled + tooltip «ما فيه زيارات تنتظر التوزيع.»
//   when nothing awaits today (D15); plain disabled while loading / on error. Hidden for field users (map §9).
//   «صدّر» (Visits, Outline, flow track-visit full) → CSV download at once + toast exported (lead: replaces the drawn
//   «نجهّز الملف»). Hidden for field users.
// Below 1024 (D10): the primary becomes the round icon button and the other actions move into a ⋯ menu next to it.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { Button } from '@/components/ui/button'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions, TabsRow } from '@/components/portal/page-top'
import { tabsFor, useRouteTop } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { primaryRightmost } from '@/lib/reading-order'
import { useHomeCareDispatch } from './provider'

function download(href) {
  const a = document.createElement('a')
  a.href = href
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/**
 * autoAssign: 'ready' | 'none' (nothing awaits → tooltip) | 'disabled' (loading / error) | 'hidden' (field users).
 * exportHref + exportCount: the Visits CSV of the current filters (omit to hide «صدّر»).
 */
export function HomeCareTop({ autoAssign = 'disabled', exportHref, exportCount = 0 }) {
  const t = useTranslations('homeCare')
  const locale = useLocale()
  const { role } = usePageContext()
  const hc = useHomeCareDispatch()
  const top = useRouteTop()
  if (!top) return null
  const { route, module: mod, crumbs, actions: base, tabLabel } = top

  const tabs = tabsFor(mod, role).map((x) => ({ value: x.value, label: t(x.label), href: x.href }))

  let primary
  if (base?.primary && autoAssign !== 'hidden') {
    primary = { ...base.primary, href: undefined, onClick: () => hc?.openAuto() }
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

  // ⋯ below 1024 holds what the round primary leaves out (D10).
  const more = primary && exp && (
    <div key="more" className="lg:hidden">
      <ResponsiveMenu
        title={t('top.more')}
        trigger={
          <Button variant="outline" size="icon" shape="round" aria-label={t('top.more')}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={[{ key: 'export', label: exp.label, icon: 'export', disabled: Boolean(exp.disabledReason), onSelect: exp.onClick }]}
      />
    </div>
  )
  const actions = primary || exp ? { export: exp, primary } : null

  return (
    <>
      <PageCrumbs items={crumbs} />
      <div className="flex min-w-0 items-center justify-between gap-4">
        <TabsRow tabs={tabs} value={route.tab} label={tabLabel} className="min-w-0" />
        {actions && (
          <div className="flex shrink-0 items-center gap-2">
            {primaryRightmost([more, <PageActions key="actions" actions={actions} />].filter(Boolean), locale)}
          </div>
        )}
      </div>
    </>
  )
}
