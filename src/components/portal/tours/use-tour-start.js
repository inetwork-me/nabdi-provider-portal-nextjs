'use client'

// useTourStart() → { start(tourKey), pending } (Wave 7 API, kept for the Dashboard «ابدأ الجولة», Help «جولة سريعة» and
// the tours card). Inside the app shell it is the v2 runner's start (tour-host.jsx: help/tour-start, then the runner
// walks the steps). Outside the provider (no shell) it falls back to posting tour-start and opening the route.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useModuleAction } from '@/hooks/use-module-action'
import { useTours } from './tour-host'

export function useTourStart() {
  const tours = useTours()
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
  // A tour already running carries on where it is («كمّل»); any other starts from its first step.
  if (tours) return { start: (key) => (tours.active?.tour === key ? tours.resume(key) : tours.start(key)), pending: tours.pending }
  return { start: fallback, pending }
}
