/**
 * Static GitHub Pages build: stands in for `next/headers`. No requests, so no headers; the one cookie the portal
 * reads (`pp_as`, the demo role switch `?as=<role>`) lives in localStorage (set by the static page runtime).
 */
const AS_KEY = 'pp_as'

function readAs() {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(AS_KEY) : null
  } catch {
    return null
  }
}

export async function cookies() {
  const jar = () => {
    const as = readAs()
    return as ? [{ name: AS_KEY, value: as }] : []
  }
  return {
    get: (name) => jar().find((c) => c.name === name),
    getAll: () => jar(),
    has: (name) => jar().some((c) => c.name === name),
    set: () => {},
    delete: () => {},
  }
}

export async function headers() {
  return new Headers()
}

export async function draftMode() {
  return { isEnabled: false, enable() {}, disable() {} }
}
