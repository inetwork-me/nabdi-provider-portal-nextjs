import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

const intl = createMiddleware(routing)
const ROLES = ['admin', 'receptionist', 'doctor', 'coordinator', 'field', 'accountant']

/**
 * next-intl locale routing. Dev only: `?as=<role>` signs in as the seeded user of that role (cookie pp_as,
 * read by src/lib/server/session.js); `?as=` with no value clears it. No UI for it (brief §6g).
 */
export default function proxy(request) {
  const res = intl(request)
  const as = request.nextUrl.searchParams.get('as')
  if (process.env.NODE_ENV !== 'production' && as !== null) {
    if (ROLES.includes(as)) res.cookies.set('pp_as', as, { path: '/', sameSite: 'lax', httpOnly: true })
    else res.cookies.delete('pp_as')
  }
  return res
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
}
