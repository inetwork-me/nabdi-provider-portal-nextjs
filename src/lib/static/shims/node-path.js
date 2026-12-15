// Static GitHub Pages build: stands in for `node:path` (only join is used, for disk paths nobody opens there).
export const join = (...parts) => parts.filter(Boolean).join('/').replace(/\/+/g, '/')
export const sep = '/'
const path = { join, sep }
export default path
