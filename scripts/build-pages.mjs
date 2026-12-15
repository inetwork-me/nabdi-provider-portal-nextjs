// Static build for GitHub Pages (free plan): `npm run build:pages` → ./out
//
// The portal is a server app (route handlers, a JSON store on disk, cookies). GitHub Pages serves plain files only,
// so this build runs the same code in the browser instead:
//  · The build runs in a copy (./.pages-build/run-*, deleted after; the working folder and a running `npm run dev` are
//    never touched). There a generated app/ folder (it wins over src/app) holds one root layout and one catch-all
//    page per locale. They render nothing themselves: src/lib/static/runtime.jsx renders the real src/app layouts +
//    pages in the browser, from the registry written to app/_pp/registry.js.
//  · NEXT_PUBLIC_STATIC_EXPORT=1 switches next.config.mjs to `output: "export"` (+ base path, trailing slashes) and
//    points the server-only modules (next/headers, node:fs …) to browser stand-ins (scripts/static-loader.cjs).
//  · The store (src/lib/server/store.js) reads data/seed from ./out/_seed and keeps changes in IndexedDB.
//  · src/proxy.js can't run on static hosting: the copy leaves it out.
//  · out/404.html sends a URL that was not built (an id: /ar/bookings/cases/BK-1/) to the placeholder page, which
//    puts the URL back. out/index.html sends the site root to /ar/. .nojekyll keeps GitHub from hiding _next.
// `npm run serve:pages` previews ./out like GitHub Pages does.
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cpSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { ROUTE_ALIASES } from '../src/lib/route-aliases.mjs'

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '/nabdi-provider-portal-nextjs'
const LOCALES = ['ar', 'en']
const DEFAULT_LOCALE = 'ar'
const PLACEHOLDER = '_'
const SRC = 'src/app'
// One folder per run: on Windows a running `npm run dev` watches the whole project and can hold a finished run's
// folder open for a moment, so old runs are cleaned up best-effort (never a reason to fail).
const ROOT = '.pages-build'
const WORK = join(ROOT, `run-${Date.now()}`)
const GEN = join(WORK, 'app')
const tidy = (p) => {
  try {
    rmSync(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  } catch {
    /* removed by the next run */
  }
}
const keep = process.argv.includes('--keep') // keep ./.pages-build for debugging

/* ───────── 1. Registry of src/app: pages (with layouts / not-found / error) and route handlers ───────── */

const toPosix = (p) => p.split('\\').join('/')
const isGroup = (s) => /^\(.+\)$/.test(s)
const segOf = (s) => (s.startsWith('[...') ? `*${s.slice(4, -1)}` : s.startsWith('[') ? `:${s.slice(1, -1)}` : s)
const imp = (file) => `() => import(${JSON.stringify('@/' + toPosix(relative('src', file)))})`

function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) walk(p, out)
    else out.push(p)
  }
  return out
}

const LOCALE_DIR = join(SRC, '[locale]')
const files = walk(SRC).map(toPosix)
const has = (f) => files.includes(toPosix(f))

/** Folders from [locale]'s child down to `dir` (the root [locale]/layout.jsx is replaced by the generated one). */
function chainDirs(dir) {
  const rel = toPosix(relative(LOCALE_DIR, dir))
  const parts = rel ? rel.split('/') : []
  return parts.map((_, i) => join(LOCALE_DIR, ...parts.slice(0, i + 1)))
}
const layoutsTo = (dir) => chainDirs(dir).map((d) => join(d, 'layout.jsx')).filter(has)
function nearest(dir, name) {
  const dirs = [LOCALE_DIR, ...chainDirs(dir)]
  for (let i = dirs.length - 1; i >= 1; i--) {
    const f = join(dirs[i], name)
    if (has(f)) return { view: f, layouts: layoutsTo(dirs[i]) }
  }
  return null
}

const rank = (seg) => (seg.startsWith('*') ? 2 : seg.startsWith(':') ? 1 : 0)
const byPattern = (a, b) => {
  for (let i = 0; i < Math.max(a.pattern.length, b.pattern.length); i++) {
    const x = a.pattern[i]
    const y = b.pattern[i]
    if (x === undefined) return -1
    if (y === undefined) return 1
    if (rank(x) !== rank(y)) return rank(x) - rank(y)
  }
  return 0
}

const pages = files
  .filter((f) => f.startsWith(toPosix(LOCALE_DIR) + '/') && f.endsWith('/page.jsx'))
  .map((f) => {
    const dir = f.slice(0, -'/page.jsx'.length)
    const rel = toPosix(relative(LOCALE_DIR, dir))
    const pattern = (rel ? rel.split('/') : []).filter((s) => !isGroup(s)).map(segOf)
    return { pattern, page: f, layouts: layoutsTo(dir), notFound: nearest(dir, 'not-found.jsx'), error: nearest(dir, 'error.jsx') }
  })
  .sort(byPattern)

const routes = files
  .filter((f) => f.endsWith('/route.js'))
  .map((f) => {
    const rel = toPosix(relative(SRC, f.slice(0, -'/route.js'.length)))
    return { pattern: rel.split('/').filter((s) => !isGroup(s)).map(segOf), file: f }
  })
  .sort(byPattern)

const staticPaths = [...pages.filter((p) => p.pattern.every((s) => rank(s) === 0)).map((p) => p.pattern.join('/')), PLACEHOLDER]

const spec = (s) => (s ? `{ view: ${imp(s.view)}, layouts: [${s.layouts.map(imp).join(', ')}] }` : 'null')
const registry = `// Generated by scripts/build-pages.mjs — do not edit.
export const LOCALES = ${JSON.stringify(LOCALES)}
export const STATIC_PATHS = ${JSON.stringify(staticPaths)}
export const ALIASES = ${JSON.stringify(ROUTE_ALIASES)}
export const PAGES = [
${pages.map((p) => `  { pattern: ${JSON.stringify(p.pattern)}, page: ${imp(p.page)}, layouts: [${p.layouts.map(imp).join(', ')}], notFound: ${spec(p.notFound)}, error: ${spec(p.error)} },`).join('\n')}
]
export const ROUTES = [
${routes.map((r) => `  { pattern: ${JSON.stringify(r.pattern)}, load: ${imp(r.file)} },`).join('\n')}
]
`

/* ───────── 2. The generated ./app (root layout + catch-all page) ───────── */

function generate() {
  rmSync(GEN, { recursive: true, force: true })
  mkdirSync(join(GEN, '_pp'), { recursive: true })
  mkdirSync(join(GEN, '[locale]', '[[...slug]]'), { recursive: true })
  writeFileSync(join(GEN, '_pp', 'registry.js'), registry)
  writeFileSync(join(GEN, '_pp', 'paths.json'), JSON.stringify(staticPaths))
  writeFileSync(
    join(GEN, '_pp', 'static-app.jsx'),
    `'use client'
// Generated by scripts/build-pages.mjs — do not edit.
import { NextIntlClientProvider } from 'next-intl'
import { StaticApp } from '@/lib/static/runtime'
import { ShellSkeleton } from '@/components/portal/app-shell/shell-skeleton'
import { PAGES, ROUTES, ALIASES, STATIC_PATHS, LOCALES } from './registry'

export function StaticIntl({ locale, messages, timeZone, children }) {
  return <NextIntlClientProvider locale={locale} messages={messages} timeZone={timeZone}>{children}</NextIntlClientProvider>
}

export function StaticRoot() {
  return <StaticApp pages={PAGES} routes={ROUTES} aliases={ALIASES} staticPaths={STATIC_PATHS} locales={LOCALES} skeleton={ShellSkeleton} />
}
`,
  )
  writeFileSync(
    join(GEN, '[locale]', 'layout.jsx'),
    `// Generated by scripts/build-pages.mjs — do not edit. Mirrors src/app/[locale]/layout.jsx for the static build.
import { Suspense } from 'react'
import { routing, DIR } from '@/i18n/routing'
import { inter, plexArabic } from '@/lib/fonts'
import requestConfig from '@/i18n/request'
import { Providers } from '@/components/providers'
import { StaticIntl, StaticRoot } from '../_pp/static-app'
import '@/app/globals.css'

export const dynamicParams = false

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }))
}

const config = (locale) => requestConfig({ requestLocale: Promise.resolve(locale) })

export async function generateMetadata({ params }) {
  const { locale } = await params
  const { messages } = await config(locale)
  const name = messages?.app?.name ?? 'Nabdi'
  return { title: { default: name, template: \`%s · \${name}\` }, description: messages?.app?.tagline }
}

export default async function LocaleLayout({ children, params }) {
  const { locale } = await params
  const { messages, timeZone } = await config(locale)
  const dir = DIR[locale]
  return (
    <html lang={locale} dir={dir} className={\`\${inter.variable} \${plexArabic.variable} h-full\`}>
      <body className="min-h-full">
        <StaticIntl locale={locale} messages={messages} timeZone={timeZone}>
          <Providers dir={dir}>
            {children}
            <Suspense fallback={null}>
              <StaticRoot />
            </Suspense>
          </Providers>
        </StaticIntl>
      </body>
    </html>
  )
}
`,
  )
  writeFileSync(
    join(GEN, '[locale]', '[[...slug]]', 'page.jsx'),
    `// Generated by scripts/build-pages.mjs — do not edit. One empty page per built path; the runtime renders the page.
import paths from '../../_pp/paths.json'

export const dynamicParams = false

export function generateStaticParams() {
  return paths.map((p) => ({ slug: p ? p.split('/') : [] }))
}

export default function Page() {
  return null
}
`,
  )
  if (existsSync('src/app/favicon.ico')) copyFileSync('src/app/favicon.ico', join(GEN, 'favicon.ico'))
}

/* ───────── 3. Build ───────── */

// The copy: what `next build` reads. node_modules resolve from the repo (the parent folder).
if (existsSync(ROOT)) for (const old of readdirSync(ROOT)) tidy(join(ROOT, old))
mkdirSync(WORK, { recursive: true })
for (const p of ['src', 'messages', 'public', 'jsconfig.json', 'next.config.mjs', 'package.json', 'scripts/static-loader.cjs']) {
  cpSync(p, join(WORK, p), { recursive: true, filter: (s) => toPosix(s) !== 'src/proxy.js' })
}

const seedVersion = createHash('sha1')
  .update(readdirSync('data/seed').sort().map((f) => readFileSync(join('data/seed', f))).join('\n'))
  .digest('hex')
  .slice(0, 12)

generate()
let status = 1
try {
  const r = spawnSync(process.execPath, [join(process.cwd(), 'node_modules/next/dist/bin/next'), 'build'], {
    cwd: WORK,
    stdio: 'inherit',
    env: { ...process.env, NEXT_PUBLIC_STATIC_EXPORT: '1', NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_SEED_VERSION: seedVersion, NEXT_TELEMETRY_DISABLED: '1' },
  })
  status = r.status ?? 1
  if (r.status === 0) {
    rmSync('out', { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
    cpSync(join(WORK, 'out'), 'out', { recursive: true })
  }
} finally {
  if (!keep) tidy(WORK)
}
if (status !== 0) process.exit(status)

/* ───────── 4. Post-process ./out ───────── */

// Next writes client-navigation payloads as nested folders (__next.$d$locale/…/__PAGE__.txt) but the browser asks for
// the dot-joined name (__next.$d$locale.….__PAGE__.txt) — a server would map that, static hosting can't. Write a flat
// copy next to each nested file so in-app navigation stays a soft (no-reload) one.
let flat = 0
function flatten(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (!e.isDirectory()) continue
    if (e.name.startsWith('__next.')) {
      const inner = (d, prefix) => {
        for (const x of readdirSync(d, { withFileTypes: true })) {
          const q = join(d, x.name)
          if (x.isDirectory()) inner(q, `${prefix}.${x.name}`)
          else {
            copyFileSync(q, join(dir, `${prefix}.${x.name}`))
            flat++
          }
        }
      }
      inner(p, e.name)
    } else flatten(p)
  }
}
flatten('out')
console.log(`Flattened ${flat} navigation payloads`)

// The data the browser store starts from.
cpSync('data/seed', 'out/_seed', { recursive: true })

writeFileSync(
  'out/index.html',
  `<!doctype html><meta charset="utf-8"><title>Nabdi</title><meta http-equiv="refresh" content="0; url=${base}/${DEFAULT_LOCALE}/"><link rel="canonical" href="${base}/${DEFAULT_LOCALE}/"><a href="${base}/${DEFAULT_LOCALE}/">Nabdi</a>\n`,
)

// GitHub Pages answers every missing path with 404.html: hand the URL to the placeholder page of its locale.
writeFileSync(
  'out/404.html',
  `<!doctype html><meta charset="utf-8"><title>Nabdi</title><script>
(function () {
  var base = ${JSON.stringify(base)}, locales = ${JSON.stringify(LOCALES)};
  var path = location.pathname;
  var rest = path.indexOf(base) === 0 ? path.slice(base.length) : path;
  var first = rest.split('/')[1];
  var locale = locales.indexOf(first) >= 0 ? first : ${JSON.stringify(DEFAULT_LOCALE)};
  if (locales.indexOf(first) < 0) rest = '/' + locale + rest;
  var back = base + rest + location.search + location.hash;
  location.replace(base + '/' + locale + '/${PLACEHOLDER}/?__p=' + encodeURIComponent(back));
})();
</script>\n`,
)
writeFileSync('out/.nojekyll', '')

const size = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(join(d, e.name)) : statSync(join(d, e.name)).size), 0)
console.log(`\nStatic site ready in ./out (base path ${base || '/'}, seed ${seedVersion}, ${(size('out') / 1e6).toFixed(1)} MB)`)
