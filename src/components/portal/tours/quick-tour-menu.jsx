'use client'

// «جولة سريعة» in the user menu (header avatar, sidebar user card, rail avatar), like Nabdi Supply's account menu and
// the Charity / Main portals: on every page, the flows of this page's module that the user's role can run, so nobody
// needs Help to start one.
//   1 tour   → a plain menu item that starts it.
//   2+ tours → desktop: a sub-menu (the page's own tour first, ✓ on done ones) + «كل الجولات (N)» (the Help Sheet in
//              place); below md: a second Bottom Sheet with 48 px rows.
// Dashboard / notifications / Help (no module) list the role's suggested tours. A running tour carries on where it is
// (useTourStart → resume).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { pageTourModule, quickTourGroups } from '@/lib/domain/tours'
import { useTours } from './tour-host'
import { useTourStart } from './use-tour-start'
import { ToursSheet } from './tours-sheet'

/**
 * { rows: [{ key, title, done }] (every group, flattened), groups: [{ key: 'here'|'section'|'shell', heading, rows }]
 * (V1.4, like Supply v1.5: headings only when there is more than one group), start(key), pending,
 * all: { open, setOpen, card, label } } — rows empty outside the shell.
 */
export function useQuickTours() {
  const tours = useTours()
  const { start, pending } = useTourStart()
  const pathname = usePathname()
  const tt = useTranslations('tours')
  const th = useTranslations('help.tours')
  const [allOpen, setAllOpen] = React.useState(false)
  const parts = React.useMemo(
    () => (tours?.ready ? quickTourGroups(pathname, tours.available, tours.forPage(pathname)?.key ?? null, tours.suggested ?? []) : { here: [], section: [], shell: [] }),
    [tours, pathname],
  )
  const doneSet = React.useMemo(() => new Set(tours?.done ?? []), [tours])
  const row = (key) => ({ key, title: tt(`${key}.title`), done: doneSet.has(key) })
  const mod = pageTourModule(pathname)
  const filled = [
    { key: 'here', heading: tt('ui.quickHere'), rows: parts.here.map(row) },
    { key: 'section', heading: mod ? tt('ui.quickSection', { section: th(`modules.${mod}`) }) : th('title'), rows: parts.section.map(row) },
    { key: 'shell', heading: tt('ui.quickShell'), rows: parts.shell.map(row) },
  ].filter((g) => g.rows.length)
  const groups = filled.length > 1 ? filled : filled.map((g) => ({ ...g, heading: null }))
  const rows = groups.flatMap((g) => g.rows)
  // The Sheet's rows tick the tours finished in this tab too.
  const card = React.useMemo(() => {
    const c = tours?.card
    if (!c) return null
    return { ...c, groups: c.groups.map((g) => ({ ...g, tours: g.tours.map((r) => ({ ...r, done: r.done || doneSet.has(r.key) })) })) }
  }, [tours, doneSet])
  return {
    rows,
    groups,
    pending,
    start: (key) => start(key),
    all: { open: allOpen, setOpen: setAllOpen, card, label: card ? th('allTours', { n: String(card.total) }) : null },
  }
}

/** «كل الجولات (N)»: the Help Sheet, opened from the user menu. */
export function QuickAllToursSheet({ quick }) {
  const { open, setOpen, card } = quick.all
  if (!card) return null
  return (
    <ToursSheet
      open={open}
      onOpenChange={setOpen}
      groups={card.groups}
      total={card.total}
      disabled={quick.pending}
      onStart={(key) => {
        setOpen(false)
        quick.start(key)
      }}
    />
  )
}

/** Below md: the page's tours as a second Bottom Sheet (the user menu is a Bottom Sheet there). */
export function QuickTourSheet({ open, onOpenChange, quick }) {
  const t = useTranslations('shell.user')
  const pick = (fn) => () => {
    onOpenChange(false)
    window.setTimeout(fn, 0)
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="bg-card pb-8" data-slot="quick-tour-sheet">
        <DrawerHeader className="gap-1 px-4 pt-2 text-start">
          <DrawerTitle className="type-title text-foreground">{t('quickTour')}</DrawerTitle>
          <DrawerDescription className="type-body-sm text-muted-foreground">{t('quickTourDesc')}</DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col overflow-y-auto px-4">
          {quick.groups.map((g) => (
            <section key={g.key} data-quick-group={g.key} className="flex flex-col">
              {g.heading && <h3 className="pt-3 type-label-sm text-muted-foreground">{g.heading}</h3>}
              <ul className="flex flex-col divide-y divide-border">
                {g.rows.map((r) => (
                  <li key={r.key}>
                    <button
                      type="button"
                      data-quick-tour={r.key}
                      disabled={quick.pending}
                      onClick={pick(() => quick.start(r.key))}
                      className="flex min-h-12 w-full items-center gap-3 py-3 text-start type-body text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50"
                    >
                      <Icon name={r.done ? 'tick-circle' : 'video'} size={20} className={r.done ? 'text-success' : 'text-primary'} />
                      <span className="min-w-0 flex-1">{r.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {quick.all.card && (
          <div className="px-4 pt-3">
            <Button variant="outline" className="h-11 w-full" onClick={pick(() => quick.all.setOpen(true))} data-quick-tour="all">
              <Icon name="video" size={16} />
              {quick.all.label}
            </Button>
          </div>
        )}
      </DrawerContent>
    </Drawer>
  )
}
