/**
 * Build flags shared by server and client code.
 * - STATIC_EXPORT: `npm run build:pages` (GitHub Pages). No server: pages and actions run in the browser on a copy of
 *   data/seed kept in IndexedDB (src/lib/static/*).
 * - isDemo(): the demo aids (fixed demo clock, demo codes on screen, simulated card payment, `?as=<role>`) are on in
 *   development and on the static demo; a real production server (`next start`) keeps them off.
 * - BASE_PATH: the GitHub Pages sub-folder (/nabdi-provider-portal-nextjs); '' everywhere else.
 */
export const STATIC_EXPORT = process.env.NEXT_PUBLIC_STATIC_EXPORT === '1'
// A function (read at call time), so tests can stub NODE_ENV.
export const isDemo = () => process.env.NODE_ENV !== 'production' || STATIC_EXPORT
export const BASE_PATH = STATIC_EXPORT ? process.env.NEXT_PUBLIC_BASE_PATH || '' : ''

/** A same-site path for places Next can't prefix itself (window.open, raw hrefs). */
export const withBase = (path) => (BASE_PATH && path?.startsWith('/') && !path.startsWith(`${BASE_PATH}/`) ? `${BASE_PATH}${path}` : path)
