// Static GitHub Pages build: stands in for `next/server` (the portal only uses connection(); nothing to wait for).
export async function connection() {}
export function after(fn) {
  Promise.resolve().then(typeof fn === 'function' ? fn : () => fn)
}
