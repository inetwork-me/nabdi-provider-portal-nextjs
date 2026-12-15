'use client'

// useTourStart() — PLUMBING STUB (Wave 7 map §8.2: builder B owns src/components/portal/tours/** and replaces this
// with the TourProvider's start). Same API for builder A (Dashboard Empty «ابدأ الجولة», Help «جولة سريعة»):
//   const { start, pending } = useTourStart(); start('firstDay')
// Today it posts help/tour-start (stores prefs.tours.pending, resolves the routes) and opens the tour's start route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useModuleAction } from '@/hooks/use-module-action'

export function useTourStart() {
  const t = useTranslations('help')
  const router = useRouter()
  const { run, pending } = useModuleAction('help')
  const start = React.useCallback(
    async (tour) => {
      const res = await run('tour-start', { tour }, { success: [t('toasts.tour.title'), t('toasts.tour.body')], tone: 'info', refresh: false })
      if (res?.href) router.push(res.href)
      return res
    },
    [run, router, t],
  )
  return { start, pending }
}
