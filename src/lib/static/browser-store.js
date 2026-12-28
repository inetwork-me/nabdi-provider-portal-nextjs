/**
 * The JSON store for the static GitHub Pages build (no server, no disk). Same API as src/lib/server/store.js:
 * - Each collection starts from the deployed seed (<base>/_seed/<name>.json, copied from data/seed by
 *   scripts/build-pages.mjs) and lives in memory; every write is saved to IndexedDB, so the visitor's changes survive
 *   a reload. A new deploy with a different seed (SEED_VERSION) starts clean.
 * - Writes are serialised (one browser tab = one process); withStoreLock units run one after another.
 * - Several tabs (2026-12-28 fix): a write starts from the saved copy, not this tab's memory, inside a Web Lock shared
 *   by the tabs, then tells the other tabs (BroadcastChannel) to drop that collection and re-render. Before, a tab
 *   opened earlier wrote its old copy back over a record another tab had made (its page then said «ما لقينا هالصفحة»).
 * - Every write fires `pp-store-change` on window: the static page runtime re-renders the current page with it
 *   (the server build does that with router.refresh()).
 */
import { BASE_PATH } from '@/lib/demo'

const DB_NAME = 'nabdi-provider-portal'
const STORE = 'collections'
const VERSION_KEY = '__seedVersion'
const SEED_VERSION = process.env.NEXT_PUBLIC_SEED_VERSION || 'dev'

const mem = new Map() // collection → rows (parsed)
const loading = new Map() // collection → Promise<rows>
let chain = Promise.resolve()
let dbPromise = null
let ready = null

const clone = (v) => (typeof structuredClone === 'function' ? structuredClone(v) : JSON.parse(JSON.stringify(v)))

function openDb() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve) => {
    if (typeof indexedDB === 'undefined') return resolve(null)
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => resolve(null) // private mode etc.: memory only
  })
  return dbPromise
}

function tx(mode, fn) {
  return openDb().then(
    (db) =>
      db &&
      new Promise((resolve) => {
        const t = db.transaction(STORE, mode)
        const out = fn(t.objectStore(STORE))
        t.oncomplete = () => resolve(out?.result)
        t.onerror = () => resolve(undefined)
        t.onabort = () => resolve(undefined)
      }),
  )
}

const idbGet = (key) => tx('readonly', (s) => s.get(key))
const idbSet = (key, value) => tx('readwrite', (s) => s.put(value, key))
const idbClear = () => tx('readwrite', (s) => s.clear())

/** First use: a saved copy from an older seed is dropped, so a redeploy shows its own seed. */
function ensureReady() {
  if (!ready) {
    ready = (async () => {
      const v = await idbGet(VERSION_KEY)
      if (v !== SEED_VERSION) {
        await idbClear()
        await idbSet(VERSION_KEY, SEED_VERSION)
      }
    })()
  }
  return ready
}

async function load(collection) {
  if (mem.has(collection)) return mem.get(collection)
  if (!loading.has(collection)) {
    const p = (async () => {
      await ensureReady()
      const saved = await idbGet(`c:${collection}`)
      let rows
      if (saved !== undefined) rows = saved
      else {
        try {
          const res = await fetch(`${BASE_PATH}/_seed/${collection}.json`, { cache: 'force-cache' })
          rows = res.ok ? await res.json() : []
        } catch {
          rows = []
        }
      }
      mem.set(collection, rows)
      return rows
    })()
    loading.set(collection, p)
    p.catch(() => loading.delete(collection))
  }
  return loading.get(collection)
}

/** The saved copy (another tab may have written since this tab read it), else memory / the seed. */
async function fresh(collection) {
  await ensureReady()
  const saved = await idbGet(`c:${collection}`)
  if (saved == null) return load(collection)
  mem.set(collection, saved)
  return saved
}

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(DB_NAME) : null
channel?.addEventListener('message', (e) => {
  const names = e.data?.all ? [...mem.keys()] : [e.data?.collection].filter(Boolean)
  for (const n of names) {
    mem.delete(n)
    loading.delete(n)
  }
  if (names.length) notifyChange()
})

/** One read-modify-write at a time across this browser's tabs (Web Locks); a plain call where there are none. */
const crossTab = (fn) =>
  typeof navigator !== 'undefined' && navigator.locks?.request ? navigator.locks.request(`${DB_NAME}:write`, fn) : fn()

let notifyTimer = null
function notifyChange() {
  if (typeof window === 'undefined') return
  clearTimeout(notifyTimer)
  notifyTimer = setTimeout(() => window.dispatchEvent(new Event('pp-store-change')), 0)
}

/** Callers may mutate what they get (the server store hands out a fresh parse each time): give a copy. */
// Like the server, a read never waits for a write (an update callback may read another collection).
export async function readCollection(collection) {
  return clone(await load(collection))
}

export function updateCollection(collection, fn) {
  const run = chain.then(() =>
    crossTab(async () => {
      const rows = clone(await fresh(collection))
      const out = await fn(rows)
      mem.set(collection, out)
      await idbSet(`c:${collection}`, out)
      channel?.postMessage({ collection })
      notifyChange()
      return out
    }),
  )
  chain = run.catch(() => {})
  return run
}

// Like the server: units (check-then-write) run one after another; their reads / writes use the write chain.
let units = Promise.resolve()
export function withStoreLock(fn) {
  const run = units.then(() => fn())
  units = run.catch(() => {})
  return run
}

/** «ارجع للبيانات الأصلية»: forget every change made in this browser. */
export async function resetStore() {
  await chain
  mem.clear()
  loading.clear()
  await idbClear()
  await idbSet(VERSION_KEY, SEED_VERSION)
  channel?.postMessage({ all: true })
  notifyChange()
}
