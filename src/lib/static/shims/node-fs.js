// Static GitHub Pages build: stands in for `node:fs` (the store uses IndexedDB there: src/lib/static/browser-store.js).
const unsupported = async () => {
  throw new Error('node:fs is not available in the static build')
}
export const promises = new Proxy({}, { get: () => unsupported })
const fs = { promises }
export default fs
