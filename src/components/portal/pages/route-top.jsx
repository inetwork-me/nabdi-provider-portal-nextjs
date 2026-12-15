'use client'

// Compact page top for the current route (brief §5b, WAVE1_MAP §2): declares the header crumbs (<PageCrumbs>) and
// renders the tabs row (tabs at the start, page actions at the end) or the actions-only row. Driven by routes.js, so
// the page, its loading.jsx and its error.jsx all show the same top.
// Role-only actions stay visible, disabled, with the tooltip «ما عندك صلاحية لهالإجراء.» (brief §6g).
// A link into a hidden module is disabled the same way (hiding never breaks a flow; WAVE1_MAP §5).
// A create action (spec.create = its module) in a module that is «closing down» for the scope (Wave 6 review M3) is
// disabled with that module's `closingTip`.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname } from '@/i18n/navigation'

import { notify } from '@/components/nabdi/notify'
import { downloadHref } from '@/lib/client/download'
import { useModuleAction } from '@/hooks/use-module-action'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { useSupport } from '@/components/portal/help/support-provider'
import { useTourStart } from '@/components/portal/tours/use-tour-start'
import { TabsRow } from '@/components/portal/page-top'
import { usePageContext } from './page-context'
import { MODULES, matchRoute, fillPath, moduleOfHref } from './routes'
import { allowed, tabsFor } from './tab-access'

export { allowed, tabsFor }

const withExportIcon = (a) => a && { ...a, icon: a.icon ?? 'export' }

/** spec → page-top action ({ label, icon, href | onClick, disabledReason }). */
export function useResolveAction(ns) {
  const t = useTranslations()
  const { role, hiddenModules = [], closingModules = [] } = usePageContext()
  return React.useCallback(
    (spec, params = {}) => {
      if (!spec) return undefined
      const href = spec.href ? fillPath(spec.href, params) : undefined
      const intoHidden = href && hiddenModules.includes(moduleOfHref(href))
      const ok = allowed(role, spec) && !intoHidden
      const closing = ok && spec.create && closingModules.includes(spec.create)
      return {
        label: t(`${ns}.${spec.label}`),
        // Figma draws the icon on the full button too (B 2005:55 tick-circle, C 2007:2914 document-download).
        icon: spec.icon ?? spec.compactIcon,
        compactIcon: spec.compactIcon,
        href: ok ? href : undefined,
        // Wave 1: the dialogs / flows behind these buttons arrive with their module wave.
        onClick: href ? undefined : () => notify.info(t('common.comingSoon')),
        disabledReason: closing ? t(`${MODULES[spec.create].ns}.closingTip`) : ok ? undefined : t('common.errors.forbidden'),
      }
    },
    [t, ns, role, hiddenModules, closingModules],
  )
}

/** Everything the current route's top needs. crumbLabel replaces a { param } crumb (record name). */
export function useRouteTop({ crumbLabel } = {}) {
  const pathname = usePathname()
  const t = useTranslations()
  const resolve = useResolveAction(useMatchNs(pathname))
  const m = matchRoute(pathname)
  if (!m) return null
  const { route, params } = m
  const mod = MODULES[route.module]
  const ns = mod.ns

  const trail = [{ label: t('common.home'), href: '/' }, { label: t(`${ns}.title`), href: mod.href }]
  for (const c of route.crumbs ?? []) {
    if (c.param) trail.push({ label: crumbLabel ?? params[c.param] })
    else {
      const values = Object.fromEntries((c.values ?? []).map((k) => [k, params[k]]))
      trail.push({ label: t(`${ns}.${c.label}`, values), href: c.href && fillPath(c.href, params) })
    }
  }
  // Settings keeps its full trail at 768 (Figma 2023:4425 «الرئيسية › بيانات المنشأة › الصلاحيات»; WAVE6_MAP §2).
  const keep = route.module === 'settings'
  const crumbs = trail.map((c, i) => (i === trail.length - 1 ? { label: c.label } : keep ? { ...c, keep: true } : c))

  const actions = route.actions && {
    export: route.actions.export && withExportIcon(resolve(route.actions.export, params)),
    secondary: resolve(route.actions.secondary, params),
    primary: resolve(route.actions.primary, params),
  }
  return { route, params, module: mod, ns, crumbs, actions, tabLabel: t(`${ns}.title`) }
}

function useMatchNs(pathname) {
  const m = matchRoute(pathname)
  return m ? MODULES[m.route.module].ns : 'common'
}


/** tabsFor with the session role from the page context. */
export function useVisibleTabs(mod) {
  const { role } = usePageContext()
  return tabsFor(mod, role)
}

function useTabs(mod) {
  const t = useTranslations(mod.ns)
  const { counts = {} } = usePageContext()
  return useVisibleTabs(mod).map((tab) => ({
    value: tab.value,
    label: t(tab.label),
    href: tab.href,
    count: tab.count && counts[tab.count] > 0 ? counts[tab.count] : undefined,
  }))
}

/** `?tab=` tabs (Reviews, Notifications): reads the query, so it sits in its own Suspense boundary. */
function QueryTabsRow({ mod, fallbackValue, ...rest }) {
  const search = useSearchParams()
  const tabs = useTabs(mod)
  const value = search.get('tab')
  const current = tabs.some((x) => x.value === value) ? value : fallbackValue
  return <TabsRow tabs={tabs} value={current} {...rest} />
}

function RouteTabsRow({ mod, value, ...rest }) {
  const tabs = useTabs(mod)
  return <TabsRow tabs={tabs} value={value} {...rest} />
}

/**
 * Wave 6 connect: the Notifications and Help tops on their Loading / Error screens (the pages' own tops replace this
 * once loaded) run the real actions instead of the Wave 1 «قريب» stub: «علّم الكل مقروء» → notifications/read (hidden
 * when the shell count says nothing is unread, as on the page), «جولة سريعة» → help/tour-start (firstDay), «كلّم الدعم»
 * → the Support dialog.
 * v1.1 #9: Bookings «تصدير» (every Bookings tab, and the ⋯ menu at 768) downloads the CSV of the list's current filters
 * (GET /api/actions/bookings/export, the List tab's ?q/clinic/range/status/ch read from the URL at click time) and
 * shows the drawn toast «جهّزنا ملف الحجوزات».
 */
function useWiredActions(route, actions) {
  const t = useTranslations()
  const locale = useLocale()
  const { counts } = usePageContext()
  const support = useSupport()
  const notes = useModuleAction('notifications')
  const tours = useTourStart()
  if (!actions || !route) return actions
  if (route.module === 'notifications') {
    const unread = counts?.notifications
    const markAll = () =>
      notes.run('read', { all: true }, { success: (r) => [t('notifications.toasts.allRead.title'), t('notifications.toasts.allRead.body', { count: r?.marked ?? unread ?? 0 })] })
    return {
      ...actions,
      primary: actions.primary && unread !== 0 ? { ...actions.primary, onClick: markAll, disabled: notes.pending, loading: notes.pending } : undefined,
    }
  }
  if (route.module === 'bookings' && actions.export && !actions.export.disabledReason) {
    const exportList = () => {
      const p = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
      p.delete('page')
      p.set('locale', locale)
      downloadHref(`/api/actions/bookings/export?${p}`)
      notify.success(t('bookings.toasts.exported.title'), { description: t('bookings.toasts.exported.body') })
    }
    return { ...actions, export: { ...actions.export, href: undefined, onClick: exportList } }
  }
  if (route.module === 'help') {
    // Wave 7: «جولة سريعة» runs the first-day tour through the tour engine.
    const tour = () => tours.start('firstDay')
    return {
      ...actions,
      secondary: actions.secondary && { ...actions.secondary, onClick: tour, disabled: tours.pending },
      primary: actions.primary && { ...actions.primary, onClick: () => (support ? support.open() : notify.info(t('common.comingSoon'))) },
    }
  }
  return actions
}

/**
 * The page top. primaryOnly: the state frames of Schedule (Staff) and Services show only the primary.
 */
export function RouteTop({ crumbLabel, primaryOnly = false }) {
  const top = useRouteTop({ crumbLabel })
  const wired = useWiredActions(top?.route, top?.actions)
  if (!top) return null
  const { route, module: mod, crumbs, tabLabel } = top
  let actions = wired
  if (primaryOnly && actions) actions = { primary: actions.primary }
  return (
    <>
      <PageCrumbs items={crumbs} />
      {route.tab && mod.tabs ? (
        mod.query ? (
          <React.Suspense fallback={<RouteTabsRow mod={mod} value={route.tab} label={tabLabel} actions={actions} />}>
            <QueryTabsRow mod={mod} fallbackValue={route.tab} label={tabLabel} actions={actions} />
          </React.Suspense>
        ) : (
          <RouteTabsRow mod={mod} value={route.tab} label={tabLabel} actions={actions} />
        )
      ) : (
        <TabsRow actions={actions} />
      )}
    </>
  )
}
