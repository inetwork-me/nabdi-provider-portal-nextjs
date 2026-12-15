// Static GitHub Pages build: stands in for `node:crypto` with the browser's Web Crypto (randomInt / randomBytes).
const web = () => globalThis.crypto

/** randomInt(max) → [0, max); randomInt(min, max) → [min, max). Rejection sampling, like Node. */
export function randomInt(min, max) {
  if (max === undefined) [min, max] = [0, min]
  const range = max - min
  if (!(range > 0) || range > 2 ** 32) throw new RangeError('randomInt range')
  const limit = Math.floor(2 ** 32 / range) * range
  const buf = new Uint32Array(1)
  do web().getRandomValues(buf)
  while (buf[0] >= limit)
  return min + (buf[0] % range)
}

/** randomBytes(n) → a Uint8Array with toString('hex' | 'base64url') like a Buffer. */
export function randomBytes(n) {
  const bytes = web().getRandomValues(new Uint8Array(n))
  const hex = () => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
  const b64 = () => btoa(String.fromCharCode(...bytes))
  bytes.toString = (enc) =>
    enc === 'hex' ? hex() : enc === 'base64url' ? b64().replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : enc === 'base64' ? b64() : hex()
  return bytes
}

export const randomUUID = () => web().randomUUID()
const crypto = { randomInt, randomBytes, randomUUID }
export default crypto
