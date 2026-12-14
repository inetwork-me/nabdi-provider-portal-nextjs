'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'

/**
 * Client side of POST /api/actions/<module>/<name> (Wave 3; useBookingAction is the same for 'bookings').
 *   const { run, pending } = useModuleAction('schedule')   // 'homeCare' posts to /api/actions/home-care/*
 *   const res = await run('approve-leave', { id, handling: 'move' }, { success: (r) => [t('toasts.approved'), …] })
 * - success: [title, description?] or (res) => [title, description]; tone 'success' (default) | 'info' | 'warning'.
 * - refresh (default true): router.refresh() after success (and after a failure) so server pages re-read the store.
 * - Errors: notify.error with <module>.errors.<key>, else common.errors.<key>, else common.errors.server; `run`
 *   resolves to null. { silent: true } → it throws instead (e.code = key, e.data = the error body with its extra
 *   fields, e.g. 409 conflict { conflicts }, 409 coverBusy { count }, 422 closedDay { reason }).
 * - check(name, body): the dry runs (save-shift / resolve-conflict / approve-leave / edit-price with check: true,
 *   leave-impact, holiday-impact): no toast, no refresh, throws on error.
 */
// Message namespace → route folder when they differ (Wave 4: homeCare messages, /api/actions/home-care/*).
const ROUTE_DIR = { homeCare: 'home-care' }

export function useModuleAction(module) {
  const dir = ROUTE_DIR[module] ?? module
  const router = useRouter()
  const tm = useTranslations(`${module}.errors`)
  const tc = useTranslations('common.errors')
  const [pending, setPending] = React.useState(false)

  const errorText = React.useCallback((code) => (tm.has(code) ? tm(code) : tc.has(code) ? tc(code) : tc('server')), [tm, tc])

  const run = React.useCallback(
    async (name, body = {}, { success, tone = 'success', refresh = true, silent = false } = {}) => {
      setPending(true)
      try {
        const res = await postAction(`/api/actions/${dir}/${name}`, body)
        const msg = typeof success === 'function' ? success(res) : success
        if (msg) notify[tone](msg[0], msg[1] ? { description: msg[1] } : undefined)
        if (refresh) router.refresh()
        return res
      } catch (e) {
        if (silent) throw e
        notify.error(errorText(e.code))
        if (refresh) router.refresh()
        return null
      } finally {
        setPending(false)
      }
    },
    [dir, router, errorText],
  )

  const check = React.useCallback((name, body = {}) => postAction(`/api/actions/${dir}/${name}`, body), [dir])

  return { run, check, pending, errorText }
}
