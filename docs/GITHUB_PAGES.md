# GitHub Pages build (free plan)

The portal is a server app: route handlers, a JSON store on disk, cookies. GitHub Pages serves plain files only. The
Pages build therefore runs **the same code in the browser**. Nothing is rewritten by hand, and the server build
(`npm run dev`, `npm run build`, `npm start`) is unchanged.

| Command | What it does |
|---|---|
| `npm run build:pages` | Static site in `./out` (base path `/nabdi-provider-portal-nextjs`, or `NEXT_PUBLIC_BASE_PATH`) |
| `npm run serve:pages` | Preview `./out` like GitHub Pages: base path, folder `index.html`, `404.html` for missing paths. Port 3401, or `PORT=…` |
| `.github/workflows/pages.yml` | On every push to `main`, builds and deploys. One-time setup: repo **Settings → Pages → Source: GitHub Actions** |

Site: `https://inetwork-me.github.io/nabdi-provider-portal-nextjs/` (redirects to `/ar/`).

## How it works

- **Build** (`scripts/build-pages.mjs`): runs in a copy (`.pages-build/run-*`, removed after), so a running
  `npm run dev` is never disturbed. The copy gets a generated `app/` (it wins over `src/app`) with one root layout and one
  catch-all page per locale. These pages render nothing themselves. The script also writes a registry of every
  `src/app` page (with its layouts, not-found and error) and every `route.js`.
- **Imports** (`scripts/static-loader.cjs`, static build only): in `src/`, `server-only` is dropped, and `'use server'`
  becomes a plain module. `next/headers`, `next/server`, `next-intl/server`, `node:fs`, `node:path` and `node:crypto`
  point to browser stand-ins in `src/lib/static/shims/`.
- **Pages** (`src/lib/static/runtime.jsx`): renders the matched `src/app` layouts + page in the browser. Async server
  components (getSession, store reads) are awaited; `redirect()` and `notFound()` behave as on the server.
- **Actions and GET routes**: a `fetch()` wrapper calls the `route.js` handler in the browser. Next's page payload
  requests for an id that was not built (`/ar/bookings/cases/NB-C-2207/`) get the built placeholder `/<locale>/_/`.
  A hard load of such a URL hits `404.html`, which hands it to the placeholder page. That page puts the URL back.
- **Data** (`src/lib/static/browser-store.js`): starts from `data/seed`, copied to `out/_seed`. Every write is saved
  to the visitor's IndexedDB, so changes survive a reload. They are per browser. A deploy with a different seed starts
  clean. Each write re-renders the page (the server build does this with `router.refresh()`).
- **Demo aids** (`isDemo()` in `src/lib/demo.js`): these are on in dev and on Pages, and off on a real
  `next start`:
  - the fixed demo clock (13 Dec 2026 10:40);
  - demo codes on screen;
  - the simulated card payment;
  - `?as=<role>` (stored in localStorage; `?as=` clears it).

  `?reset=1` drops this browser's changes.

## Rules for new code (keep both builds working)

- Server code may use only what the stand-ins cover: `cookies()`, `headers()`, `connection()`, `getTranslations`,
  `getLocale`, `getFormatter`, `randomInt`, `randomBytes`. No other Node API (`Buffer`, `process.cwd()`, `fs`) outside
  `src/lib/server/store.js`.
- Store access goes through `readCollection` / `updateCollection` / `withStoreLock` only.
- A URL Next can't prefix (`window.open`, a raw `<a href>`, `<img src>` of `public/`) goes through `withBase()` from
  `@/lib/demo`. A file download from a GET route goes through `downloadHref()` from `@/lib/client/download`. Plain
  `fetch('/api/…')` and `<Link>` need nothing.
- A route handler reads only `request.json()`, `request.headers`, `request.url` / `request.nextUrl`.
- New pages and routes need nothing: the registry is generated at build time.
- Check with `npm run build:pages && npm run serve:pages`.
