'use client'

// Services page top (map §2.6–2.9, routes.js): Wave 1 crumbs + tabs row, with the actions wired to this module's
// overlays instead of the Wave 1 «قريب» stub:
//   «أضف خدمة» → Add service sheet (edit-service write: admin; coordinator home only; doctor / accountant disabled +
//   tooltip) · «صدّر القائمة» / «صدّر السجل» → CSV download · detail «اخفِ الخدمة» (or «رجّعها للمرضى» when hidden) +
//   «عدّل الخدمة» → Edit price (pending / declined: the request actions live on Pending review).
// primaryOnly: the Services state frames (Empty / Loading / Error) show only «أضف خدمة».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { useServices } from './overlays'

function download(href) {
  const a = document.createElement('a')
  a.href = href
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** exportHref: the CSV URL of the current tab (list / log). service: the detail page's service (+ rights); crumbLabel: its name. */
export function ServicesTop({ exportHref, service, crumbLabel, primaryOnly = false }) {
  const t = useTranslations('services')
  const tc = useTranslations('common.errors')
  const svc = useServices()
  const { counts } = usePageContext()
  const top = useRouteTop({ crumbLabel })
  if (!top) return null
  const { route, module: mod, crumbs, actions: base, tabLabel } = top
  const forbidden = tc('forbidden')

  let actions = null
  if (base) {
    actions = {}
    if (base.primary && !service) {
      actions.primary = { ...base.primary, href: undefined, onClick: () => svc.openAdd(), disabledReason: svc.canAdd ? undefined : forbidden }
    }
    if (base.export && exportHref && !primaryOnly) actions.export = { ...base.export, href: undefined, onClick: () => download(exportHref) }
    if (service) {
      const live = ['live', 'price-review'].includes(service.status)
      const hidden = service.visible === false
      actions.secondary = {
        ...base.secondary,
        label: hidden ? t('menu.show') : base.secondary.label,
        icon: hidden ? 'eye' : base.secondary.icon,
        href: undefined,
        onClick: () => (hidden ? svc.show(service) : svc.openHide(service)),
        disabledReason: !service.rights?.toggle ? (svc.canHide && !live ? t('catalog.visibleLocked') : forbidden) : undefined,
      }
      actions.primary = {
        ...base.primary,
        href: undefined,
        onClick: () => svc.openPrice(service),
        disabledReason: !service.rights?.edit ? forbidden : !live ? t('catalog.visibleLocked') : undefined,
      }
    }
  }

  const tabs = route.tab && mod.tabs ? mod.tabs.map((x) => ({ value: x.value, label: t(x.label), href: x.href, count: x.count && counts?.[x.count] > 0 ? counts[x.count] : undefined })) : null
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow tabs={tabs} value={route.tab} label={tabLabel} actions={actions} />
    </>
  )
}

