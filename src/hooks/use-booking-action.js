'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'

/**
 * Client side of POST /api/actions/bookings/<name> (Wave 2). Posts, refreshes the server data, shows errors.
 *   const { run, pending } = useBookingAction()
 *   const res = await run('accept', { id }, { success: [t('toasts.accepted'), t('toasts.acceptedBody')], tone: 'success' })
 * - success: [title, description?] or a function (res) => [title, description] (e.g. a body built from res.channels);
 *   tone: 'success' (default) | 'info' | 'warning' (map §3: Declined / Removed / Reminder / New code = info,
 *   Cancelled / No-show = warning).
 * - refresh (default true): router.refresh() after success so server pages re-read the store.
 * - On failure: notify.error with bookings.errors.<key>, else common.errors.<key>, else common.errors.server; `run`
 *   resolves to null (it never throws). Pass { silent: true } to handle errors yourself (then it throws the error,
 *   whose .code is the key — e.g. show 'wrongCode' / 'outOfRange' inline in a dialog).
 */
export function useBookingAction() {
  const router = useRouter()
  const tb = useTranslations('bookings.errors')
  const tc = useTranslations('common.errors')
  const [pending, setPending] = React.useState(false)

  const errorText = React.useCallback(
    (code) => (tb.has(code) ? tb(code) : tc.has(code) ? tc(code) : tc('server')),
    [tb, tc],
  )

  const run = React.useCallback(
    async (name, body = {}, { success, tone = 'success', refresh = true, silent = false } = {}) => {
      setPending(true)
      try {
        const res = await postAction(`/api/actions/bookings/${name}`, body)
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
    [router, errorText],
  )

  return { run, pending, errorText }
}
