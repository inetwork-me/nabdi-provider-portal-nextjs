import 'server-only'

/**
 * Route Handler helpers for module actions (POST /api/actions/<module>/<action>).
 * Errors carry a message key (`error`) the client looks up in messages: `common.errors.<key>` or the module's own.
 */
export const ok = (data = {}, init) => Response.json({ ok: true, ...data }, init)
export const fail = (error, status = 400, extra = {}) => Response.json({ ok: false, error, ...extra }, { status })

/**
 * Parse the JSON body; returns [body, null] or [null, Response].
 * CSRF guard for every action: the body must be `application/json` (a cross-site form or text/plain POST can't
 * send it without a CORS preflight, which these routes never answer) and a present Origin must be this host.
 */
export async function readJson(request) {
  const origin = request.headers.get('origin')
  if (origin) {
    let host = null
    try { host = new URL(origin).host } catch { /* malformed → refused below */ }
    if (host !== request.headers.get('host')) return [null, fail('forbidden', 403)]
  }
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return [null, fail('invalidBody', 415)]
  try {
    const body = await request.json()
    if (!body || typeof body !== 'object') return [null, fail('invalidBody')]
    return [body, null]
  } catch {
    return [null, fail('invalidBody')]
  }
}

/** Wrap a handler: unexpected throws become 500 { error: 'server' } (logged), never an HTML error page. */
export function action(handler) {
  return async (request, ctx) => {
    try {
      return await handler(request, ctx)
    } catch (e) {
      if (!(e instanceof ActionError)) console.error('[action]', e)
      return fail(e?.code ?? 'server', e?.status ?? 500, e?.extra ?? {})
    }
  }
}

/** Throw inside an action to answer with a 4xx and a message key; `extra` fields ride along ({ ok: false, error, …extra }). */
export class ActionError extends Error {
  constructor(code, status = 400, extra = {}) { super(code); this.code = code; this.status = status; this.extra = extra }
}
