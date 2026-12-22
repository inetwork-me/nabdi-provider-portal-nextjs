'use client'

import * as React from 'react'
import { useLocale } from 'next-intl'

/**
 * Vehicle overlay data from GET /{locale}/home-care/vehicles/sheet?code= → { detail, form, options } (null while
 * loading; { error } on failure). code '' → Add sheet options only. `given` skips the fetch (the vehicle page already
 * has the detail). Refetches each time `open` turns true.
 */
export function useVehicleData(code, open, given = null) {
  const locale = useLocale()
  const [state, setState] = React.useState({ key: null, data: null })
  const [round, setRound] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setRound((n) => n + 1)
  }
  const skip = Boolean(given)
  const key = `${code}|${round}`
  React.useEffect(() => {
    if (!open || skip) return
    let alive = true
    const q = code ? `?code=${encodeURIComponent(code)}` : ''
    fetch(`/${locale}/home-care/vehicles/sheet${q}`, { headers: { accept: 'application/json' } })
      .then((r) => r.json())
      .then((res) => alive && setState({ key, data: res?.ok ? res : { error: res?.error ?? 'server' } }))
      .catch(() => alive && setState({ key, data: { error: 'network' } }))
    return () => {
      alive = false
    }
  }, [code, open, skip, locale, key])
  return given ?? (state.key === key ? state.data : null)
}
