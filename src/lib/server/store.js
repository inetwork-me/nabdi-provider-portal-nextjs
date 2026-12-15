import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { STATIC_EXPORT } from '@/lib/demo'
import * as browserStore from '@/lib/static/browser-store'

/**
 * JSON file store. One file per collection in data/db (seeded from data/seed/*.json on first read).
 * Data logic lives in src/lib/server/*, never in components.
 * - Writes are atomic (write file.tmp, then rename) and serialised per collection.
 * - The first-read seeding of a collection runs once even under parallel requests.
 * - Reads and writes wait for a running reset.
 */
// PP_DATA_DIR (tests only): a scratch folder for the working copy + lock file, so route tests never touch the dev
// server's data/db. The seed is always the repo's data/seed.
// The static GitHub Pages build has no disk: every export below hands over to src/lib/static/browser-store.js.
const CWD = STATIC_EXPORT ? '' : process.cwd()
const DATA_DIR = process.env.PP_DATA_DIR || path.join(CWD, 'data')
const SEED_DIR = path.join(CWD, 'data', 'seed')
const DB_DIR = path.join(DATA_DIR, 'db')
const locks = new Map()
const ensuring = new Map()
let resetting = Promise.resolve()

const fileOf = (collection) => path.join(DB_DIR, `${collection}.json`)

const RETRY = new Set(['EPERM', 'EBUSY', 'EACCES'])
const pause = (ms) => new Promise((r) => setTimeout(r, ms))

/**
 * Write file.tmp then rename over the target. On Windows a rename can fail with EPERM/EBUSY while another reader
 * holds the target open: retry a few times with a short back-off. `ifMissing`: seeding only — if another instance
 * created the file meanwhile, keep theirs.
 */
async function writeAtomic(file, text, { ifMissing = false } = {}) {
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2)}.tmp`
  await fs.writeFile(tmp, text)
  for (let attempt = 0; ; attempt++) {
    try {
      await fs.rename(tmp, file)
      return
    } catch (e) {
      const exists = await fs.access(file).then(() => true, () => false)
      if (ifMissing && exists) { await fs.rm(tmp, { force: true }); return }
      if (!RETRY.has(e?.code) || attempt >= 6) { await fs.rm(tmp, { force: true }); throw e }
      await pause(15 * (attempt + 1))
    }
  }
}

function ensure(collection) {
  if (!ensuring.has(collection)) {
    const p = (async () => {
      const file = fileOf(collection)
      try {
        await fs.access(file)
      } catch {
        await fs.mkdir(DB_DIR, { recursive: true })
        let seed = '[]' // missing seed → empty list
        try { seed = await fs.readFile(path.join(SEED_DIR, `${collection}.json`), 'utf8') } catch {}
        await writeAtomic(file, seed, { ifMissing: true })
      }
      return file
    })()
    ensuring.set(collection, p)
    p.catch(() => ensuring.delete(collection))
  }
  return ensuring.get(collection)
}

/**
 * Read the file; if it vanished (a reset from another module instance: in dev, pages and route handlers each hold
 * their own copy of this module and its `ensuring` cache), forget the cached seeding and seed again once.
 */
async function readFile(collection) {
  try {
    return await fs.readFile(await ensure(collection), 'utf8')
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e
    ensuring.delete(collection)
    return fs.readFile(await ensure(collection), 'utf8')
  }
}

export async function readCollection(collection) {
  if (STATIC_EXPORT) return browserStore.readCollection(collection)
  await resetting
  return JSON.parse(await readFile(collection))
}

/** Read-modify-write under a per-collection lock. `fn` gets the rows and returns the new rows. */
export async function updateCollection(collection, fn) {
  if (STATIC_EXPORT) return browserStore.updateCollection(collection, fn)
  await resetting
  const prev = locks.get(collection) ?? Promise.resolve()
  const next = prev.then(async () => {
    const rows = JSON.parse(await readFile(collection))
    const out = await fn(rows)
    await writeAtomic(await ensure(collection), JSON.stringify(out, null, 2))
    return out
  })
  locks.set(collection, next.catch(() => {}))
  return next
}

const LOCK_FILE = path.join(DATA_DIR, '.write.lock')
const LOCK_STALE_MS = 15000
let inProcess = Promise.resolve()

async function acquireFileLock() {
  for (let attempt = 0; ; attempt++) {
    try {
      const h = await fs.open(LOCK_FILE, 'wx')
      await h.writeFile(String(Date.now()))
      await h.close()
      return
    } catch (e) {
      if (e?.code !== 'EEXIST') throw e
      const st = await fs.stat(LOCK_FILE).catch(() => null)
      if (st && Date.now() - st.mtimeMs > LOCK_STALE_MS) { await fs.rm(LOCK_FILE, { force: true }); continue }
      if (attempt > 600) throw Object.assign(new Error('store busy'), { code: 'storeBusy', status: 503 })
      await pause(10 + Math.min(attempt, 20) * 5)
    }
  }
}

/**
 * Run a multi-collection write as one unit: re-read, check, write. Serialised in this process AND across processes
 * / module instances (a lock file next to data/db), so two requests can't both pass a check on the same stock.
 * Everything that checks-then-writes (write-off, add batch, accept a recommendation …) must run inside withStoreLock.
 * `fn` gets no arguments; use readCollection / updateCollection inside it as usual.
 */
export function withStoreLock(fn) {
  if (STATIC_EXPORT) return browserStore.withStoreLock(fn)
  const run = inProcess.then(async () => {
    await resetting
    await acquireFileLock()
    try {
      return await fn()
    } finally {
      await fs.rm(LOCK_FILE, { force: true })
    }
  })
  inProcess = run.catch(() => {})
  return run
}

/** Drop the working copy so the next read re-seeds (tests and the dev "reset demo data" route). Waits for pending writes. */
export async function resetStore() {
  if (STATIC_EXPORT) return browserStore.resetStore()
  const run = async () => {
    await Promise.all([...locks.values()])
    // Windows: a reader can hold a file open for a moment (ENOTEMPTY / EBUSY / EPERM): fs.rm retries those.
    await fs.rm(DB_DIR, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
    ensuring.clear()
  }
  // A failed reset must not leave `resetting` rejected: every read and write awaits it (one ENOTEMPTY used to wedge the
  // whole store until a restart). The caller still gets the error.
  const job = resetting.then(run)
  resetting = job.catch(() => {})
  return job
}
