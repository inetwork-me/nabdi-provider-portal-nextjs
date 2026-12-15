'use client'

// useTourStart() → { start(tourKey), pending } (Wave 7 builder B; same API as the plumbing stub, builder A uses it on
// the Dashboard Empty «ابدأ الجولة», Help uses it for «جولة سريعة» and the tours card).
// Inside the app shell it is the TourProvider's start: help/tour-start, then the engine walks the steps (popover,
// anchors, progress). Outside the provider (no shell) it falls back to the stub: post tour-start and open the route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useModuleAction } from '@/hooks/use-module-action'
import { useTour } from './tour-provider'

export function useTourStart() {
  const tour = useTour()
  const t = useTranslations('help')
  const router = useRouter()
  const { run, pending } = useModuleAction('help')
  const fallback = React.useCallback(
    async (key) => {
      const res = await run('tour-start', { tour: key }, { success: [t('toasts.tour.title'), t('toasts.tour.body')], tone: 'info', refresh: false })
      if (res?.href) router.push(res.href)
      return res
    },
    [run, router, t],
  )
  if (tour) return { start: tour.start, pending: tour.pending }
  return { start: fallback, pending }
}
