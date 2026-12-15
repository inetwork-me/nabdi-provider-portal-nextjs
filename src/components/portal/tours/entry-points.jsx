'use client'

// Guided tours v2 · entry points (docs/TOURS.md). The others stay where Wave 7 put them:
//   Help › tours card + «كل الجولات (N)» Sheet   help-view.jsx ToursCard + tours-sheet.jsx (server tourCard rows)
//   Help page action «جولة سريعة»                 route-top.jsx (firstDay)
//   Dashboard first sign-in «ابدأ الجولة»         dashboard-empty.jsx (firstDay)
//   all of them start through useTourStart() → useTours().start(key).
// This file: «جولة سريعة» in the account menu (next to «المساعدة»): the first tour this user can run for the page they
// are on (tour `pages`, else its first step's route), else the first-day tour.
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { useTours } from './tour-host'

export const QUICK_FALLBACK = 'firstDay'

/** The account menu's «جولة سريعة» item ({ key, icon, label, onSelect }), or null outside the app shell. */
export function useQuickTourItem() {
  const tours = useTours()
  const t = useTranslations('shell.user')
  const pathname = usePathname()
  if (!tours?.ready) return null
  const tour = tours.forPage(pathname)
  const key = tour?.key ?? (tours.available.includes(QUICK_FALLBACK) ? QUICK_FALLBACK : null)
  if (!key) return null
  return { key: 'quickTour', icon: 'video', label: t('quickTour'), disabled: tours.pending, onSelect: () => tours.start(key) }
}
