// Static GitHub Pages build only (next.config.mjs adds it when NEXT_PUBLIC_STATIC_EXPORT=1): the portal's server code
// runs in the browser there, so in files under src/ the server-only imports point to browser stand-ins
// (src/lib/static/shims) and a 'use server' file becomes a plain module. Next checks `server-only` / `next/headers`
// by name in client code, so a resolve alias is not enough; Next's own modules keep the real ones.
const SHIMS = {
  'server-only': null, // dropped
  'next/headers': '@/lib/static/shims/next-headers',
  'next/server': '@/lib/static/shims/next-server',
  'next-intl/server': '@/lib/static/shims/next-intl-server',
  'node:fs': '@/lib/static/shims/node-fs',
  'node:path': '@/lib/static/shims/node-path',
  'node:crypto': '@/lib/static/shims/node-crypto',
}

module.exports = function staticLoader(source) {
  const file = (this.resourcePath || '').replace(/\\/g, '/')
  if (!/\/src\//.test(file) || /\/src\/lib\/static\/shims\//.test(file) || /node_modules/.test(file)) return source
  // A 'use server' function (rescheduleSlots) becomes a plain async function: there is no server to call.
  let out = source.replace(/^(\s*)(['"])use server\2;?/, '$1')
  for (const [from, to] of Object.entries(SHIMS)) {
    const q = from.replace(/[/.]/g, (c) => `\\${c}`)
    if (to === null) out = out.replace(new RegExp(`^import\\s+['"]${q}['"];?\\s*$`, 'gm'), '')
    else out = out.replace(new RegExp(`(from\\s+|import\\(\\s*)(['"])${q}\\2`, 'g'), `$1$2${to}$2`)
  }
  return out
}
