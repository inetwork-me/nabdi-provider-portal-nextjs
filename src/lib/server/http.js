import 'server-only'

/**
 * Route Handler helpers for module actions (POST /api/actions/<module>/<action>).
 * Errors carry a message key (`error`) the client looks up in messages: `common.errors.<key>` or the module's own.
 */
export const ok = (data = {}, init) => Response.json({ ok: true, ...data }, init)
export const fail = (error, status = 400, extra = {}) => Response.json({ ok: false, error, ...extra }, { status })

/** Parse the JSON body; returns [body, null] or [null, Response]. */
export async function readJson(request) {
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
      console.error('[action]', e)
      return fail(e?.code ?? 'server', e?.status ?? 500)
    }
  }
}

/** Throw inside an action to answer with a 4xx and a message key. */
export class ActionError extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status }
}
