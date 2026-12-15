'use client'

/**
 * The static GitHub Pages build (scripts/build-pages.mjs). There is no server, so this runs the portal's own server
 * code in the browser:
 * - Pages: the route's layouts + page (src/app/**) are rendered here. Their async server parts (getSession, store reads,
 *   redirect / notFound) are awaited by resolveTree(); what is left is the usual client tree. Any store write fires
 *   `pp-store-change` and the page renders again (the server build's router.refresh()).
 * - Route handlers (POST /api/actions/*, the GET exports / sheets) are called in the browser by a fetch() wrapper.
 * - Next's own requests for a page payload of a URL with an id that was not built (/bookings/cases/BK-1/) get the
 *   payload of the one built placeholder (/<locale>/_/): every page here is the same catch-all.
 * - A hard load of such a URL hits GitHub's 404.html, which sends it to /<locale>/_/?__p=<url>; the URL is put back.
 * Demo aids (DEMO in src/lib/demo.js): `?as=<role>` signs in as that role, `?reset=1` drops this browser's changes.
 */
import * as React from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useLocale, useMessages } from 'next-intl'
import { BASE_PATH } from '@/lib/demo'
import { setStaticIntl } from './shims/next-intl-server'
import { resetStore } from './browser-store'

const AS_KEY = 'pp_as'
const ROLES = ['admin', 'receptionist', 'doctor', 'coordinator', 'field', 'accountant']
export const PLACEHOLDER = '_'

/* ───────────── routes ───────────── */

const split = (path) => path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean)

/** pattern: ['bookings', ':id', '*rest'] → params or null. Static segments beat dynamic ones (sorted by the builder). */
export function matchPattern(pattern, segs) {
  const params = {}
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i]
    if (p.startsWith('*')) {
      if (i >= segs.length) return null
      params[p.slice(1)] = segs.slice(i).map(decodeURIComponent)
      return params
    }
    if (i >= segs.length) return null
    if (p.startsWith(':')) params[p.slice(1)] = decodeURIComponent(segs[i])
    else if (p !== segs[i]) return null
  }
  return pattern.length === segs.length ? params : null
}

const findRoute = (list, segs) => {
  for (const r of list) {
    const params = matchPattern(r.pattern, segs)
    if (params) return { route: r, params }
  }
  return null
}

const stripBase = (path) => (BASE_PATH && path.startsWith(BASE_PATH) ? path.slice(BASE_PATH.length) || '/' : path)

/* ───────────── fetch → route handlers / page payloads ───────────── */

let installed = false
function installFetch({ routes, staticPaths, locales }) {
  if (installed || typeof window === 'undefined') return
  installed = true
  const original = window.fetch.bind(window)
  const known = new Set(staticPaths)

  window.fetch = async (input, init) => {
    let url
    try {
      url = new URL(typeof input === 'string' || input instanceof URL ? String(input) : input.url, window.location.href)
    } catch {
      return original(input, init)
    }
    if (url.origin !== window.location.origin) return original(input, init)
    const path = stripBase(url.pathname)
    const segs = split(path)

    // Next's page payloads (.txt files of the export): a URL that was not built → the placeholder's payload.
    const last = segs[segs.length - 1] ?? ''
    if (last.endsWith('.txt') && locales.includes(segs[0])) {
      const dir = segs.slice(0, -1)
      const page = dir.slice(1).join('/')
      if (!known.has(page)) {
        const to = `${BASE_PATH}/${segs[0]}/${PLACEHOLDER}/${last}${url.search}`
        return original(typeof input === 'string' || input instanceof URL ? to : new Request(to, input), init)
      }
      return original(input, init)
    }

    const hit = findRoute(routes, segs)
    const method = (init?.method ?? (typeof input === 'object' && 'method' in input ? input.method : 'GET')).toUpperCase()
    // Next's prefetch first checks the page itself (HEAD /ar/bookings/BK-1/): a page that was not built → the placeholder.
    if (!hit && locales.includes(segs[0]) && !last.includes('.') && (method === 'HEAD' || method === 'GET')) {
      const page = segs.slice(1).join('/')
      if (!known.has(page)) return original(`${BASE_PATH}/${segs[0]}/${PLACEHOLDER}/${url.search}`, { ...init, method })
    }
    if (!hit) return original(input, init)
    const mod = await hit.route.load()
    const handler = mod[method]
    if (!handler) return new Response(null, { status: 405 })
    const request = new Request(url, typeof input === 'object' && !(input instanceof URL) ? input : init)
    // Route handlers read request.nextUrl (a NextRequest on the server).
    Object.defineProperty(request, 'nextUrl', { value: new URL(url.href), configurable: true })
    try {
      return await handler(request, { params: Promise.resolve(hit.params) })
    } catch (e) {
      console.error('[static route]', path, e)
      return Response.json({ ok: false, error: 'server' }, { status: 500 })
    }
  }
}

/* ───────────── server tree → client tree ───────────── */

const nextError = (e) => typeof e?.digest === 'string' && /^NEXT_(REDIRECT|HTTP_ERROR_FALLBACK|NOT_FOUND)/.test(e.digest)
const isThenable = (v) => v && typeof v.then === 'function'
const isClass = (t) => Boolean(t?.prototype?.isReactComponent)

/**
 * Expand server components: async ones are awaited; sync functions are called too, and one that uses a hook (a client
 * component: calling it outside React throws) is kept as it is. Elements in props (children, fallback, icons…) are
 * expanded the same way. redirect() / notFound() errors go up to the caller.
 */
async function resolveTree(node) {
  if (node == null || typeof node !== 'object') return node
  if (Array.isArray(node)) return Promise.all(node.map(resolveTree))
  if (isThenable(node)) return resolveTree(await node)
  if (!React.isValidElement(node)) return node

  const { type, props, key } = node
  if (typeof type === 'function' && !isClass(type)) {
    let out
    try {
      out = type(props)
    } catch (e) {
      if (nextError(e)) throw e
      return resolveProps(node) // a client component (hooks) — React renders it
    }
    if (isThenable(out)) out = await out
    const resolved = await resolveTree(out)
    return key != null ? React.createElement(React.Fragment, { key }, resolved) : resolved
  }
  return resolveProps(node)
}

async function resolveProps(el) {
  const next = {}
  let changed = false
  for (const [k, v] of Object.entries(el.props)) {
    if (React.isValidElement(v) || Array.isArray(v) || isThenable(v)) {
      const r = await resolveTree(v)
      if (r !== v) {
        next[k] = r
        changed = true
      }
    }
  }
  return changed ? React.cloneElement(el, next) : el
}

/** NEXT_REDIRECT;replace;/ar/x;307; → '/ar/x' */
const redirectUrl = (e) => (e.digest.startsWith('NEXT_REDIRECT') ? e.digest.split(';')[2] : null)

/* ───────────── error boundary (client render errors) ───────────── */

class Boundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error) {
    return { error }
  }
  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null })
  }
  render() {
    if (this.state.error) return this.props.fallback(this.state.error, () => this.setState({ error: null }))
    return this.props.children
  }
}

/* ───────────── the app ───────────── */

const load = async (loader) => (loader ? (await loader()).default : null)

async function buildTree(entry, params, searchParams, retry) {
  const P = Promise.resolve(params)
  const SP = Promise.resolve(searchParams)
  const [layouts, Page] = await Promise.all([Promise.all(entry.layouts.map(load)), load(entry.page)])
  let el = React.createElement(Page, { params: P, searchParams: SP })
  for (let i = layouts.length - 1; i >= 0; i--) el = React.createElement(layouts[i], { params: P }, el)
  return resolveTree(el)
}

async function buildFallback(kind, entry, params, retry, error) {
  const spec = kind === 'notFound' ? entry?.notFound : entry?.error
  if (!spec) return kind === 'notFound' ? <p className="p-8 text-center">404</p> : <p className="p-8 text-center">Error</p>
  const P = Promise.resolve(params)
  const [layouts, View] = await Promise.all([Promise.all(spec.layouts.map(load)), load(spec.view)])
  let el = React.createElement(View, kind === 'error' ? { error, retry, reset: retry } : {})
  for (let i = layouts.length - 1; i >= 0; i--) el = React.createElement(layouts[i], { params: P }, el)
  try {
    return await resolveTree(el)
  } catch {
    return React.createElement(View, kind === 'error' ? { error, retry, reset: retry } : {})
  }
}

export function StaticApp({ pages, routes, aliases, staticPaths, locales, skeleton: Skeleton }) {
  const pathname = usePathname() ?? '/'
  const search = useSearchParams()
  const router = useRouter()
  const locale = useLocale()
  const messages = useMessages()
  const [tree, setTree] = React.useState(null)
  const [tick, setTick] = React.useState(0)
  const [ready, setReady] = React.useState(false)
  const seq = React.useRef(0)
  const handover = React.useRef(null)

  installFetch({ routes, staticPaths, locales })
  setStaticIntl({ locale, messages })

  // Once per load: the 404.html hand-over (?__p=), the demo role switch (?as=) and «reset demo data» (?reset=1).
  // The URL is changed through Next's router (it would put back a URL changed behind its back on the next refresh).
  React.useEffect(() => {
    const sp = new URLSearchParams(window.location.search)
    const as = sp.get('as')
    if (as !== null) {
      try {
        if (ROLES.includes(as)) window.localStorage.setItem(AS_KEY, as)
        else window.localStorage.removeItem(AS_KEY)
      } catch {}
    }
    let back = sp.get('__p')
    back = back && back.startsWith('/') ? stripBase(back) : null
    const reset = sp.get('reset') === '1' ? resetStore() : Promise.resolve()
    reset.then(() => {
      if (back) {
        handover.current = back
        router.replace(back, { scroll: false })
      } else if (as !== null || sp.has('reset')) {
        // One-time switches: drop them from the URL so a reload doesn't repeat them.
        sp.delete('as')
        sp.delete('reset')
        const q = sp.toString()
        router.replace(`${stripBase(window.location.pathname)}${q ? `?${q}` : ''}${window.location.hash}`, { scroll: false })
      }
      setReady(true)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Re-render on every store write (the server build refreshes the route).
  React.useEffect(() => {
    const on = () => setTick((n) => n + 1)
    window.addEventListener('pp-store-change', on)
    return () => window.removeEventListener('pp-store-change', on)
  }, [])

  const searchKey = search?.toString() ?? ''

  React.useEffect(() => {
    if (!ready) return
    const my = ++seq.current
    // The URL bar is the truth, except on the placeholder while a 404 hand-over is moving to the real URL.
    const here = stripBase(window.location.pathname)
    const onPlaceholder = split(here)[1] === PLACEHOLDER && split(here).length === 2
    if (!onPlaceholder) handover.current = null
    const target = new URL(onPlaceholder && handover.current ? handover.current : `${here}${window.location.search}`, window.location.origin)
    const logical = target.pathname
    const segs = split(logical)
    const loc = locales.includes(segs[0]) ? segs[0] : locale
    const rest = locales.includes(segs[0]) ? segs.slice(1) : segs
    const sp = Object.fromEntries(target.searchParams)
    delete sp.__p
    const retry = () => setTick((n) => n + 1)

    // Old route names (next.config redirects in the server build).
    const restPath = `/${rest.join('/')}`
    for (const [from, to] of aliases) {
      const params = matchPattern(split(from), rest)
      if (params) {
        const target = to.replace(/:(\w+)/g, (_, k) => encodeURIComponent(params[k]))
        router.replace(`/${loc}${target}`)
        return
      }
    }
    void restPath

    const hit = findRoute(pages, rest)
    const params = { ...(hit?.params ?? {}), locale: loc }
    const show = (el) => {
      if (my === seq.current) setTree(el)
    }
    const fallback = (kind, error) => buildFallback(kind, hit?.route, params, retry, error).then(show)

    if (!hit) {
      fallback('notFound')
      return
    }
    buildTree(hit.route, params, sp, retry).then(show, (e) => {
      if (my !== seq.current) return
      const to = nextError(e) ? redirectUrl(e) : null
      if (to) router.replace(to)
      else if (nextError(e)) fallback('notFound')
      else {
        console.error('[static page]', logical, e)
        fallback('error', e)
      }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pathname, searchKey, tick])

  if (!tree) return Skeleton ? <Skeleton /> : null
  return (
    <Boundary resetKey={`${pathname}?${searchKey}#${tick}`} fallback={(error) => <p className="p-8 text-center">{String(error?.message ?? error)}</p>}>
      {tree}
    </Boundary>
  )
}
