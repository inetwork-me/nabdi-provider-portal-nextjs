'use client'

/**
 * POST JSON to a module action and return the parsed body. Throws an Error whose `.code` is the server's
 * message key ('server' / 'network' when unknown). Callers show it with notify.error and then router.refresh().
 */
export async function postAction(url, body = {}) {
  let res
  try {
    res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  } catch {
    throw Object.assign(new Error('network'), { code: 'network' })
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data.ok === false) throw Object.assign(new Error(data.error ?? 'server'), { code: data.error ?? 'server', data })
  return data
}
