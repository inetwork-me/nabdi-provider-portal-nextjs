import 'server-only'
import { riyadhIso } from '@/lib/domain/pause'
import { isDemo } from '@/lib/demo'

/**
 * The demo clock: ONE place that answers "what time is it" for the server (Wave 2 lead decision).
 *
 *   settings.clock === 'fixed' (the seed default) → every rule and every stamp uses settings.now
 *     ('2026-12-13T10:40:00+03:00', Sun 4 Rajab 1448). Deterministic: requests never expire on their own, the
 *     payment code is live, Sultan Al-Harbi is 20 min late, screenshots match Figma after every reset.
 *     Actions stamp their times with this same value (checkedInAt, sentAt, issuedAt … = 10:40:00).
 *   settings.clock === 'real' → the wall clock (Riyadh ISO). Use it to watch the 15-min reply window or the
 *     10-min payment code run out server-side.
 *
 * PRODUCTION = REAL TIME (Wave 2 review S3): the fixed clock is a demo / development aid only. When
 * DEMO is off (a real production server; DEMO stays on in dev and on the static GitHub Pages demo) the settings are ignored and every rule uses the wall clock, so requests
 * expire, payment codes run out and no-show timing moves (same guard as demoCode, pay-simulate and DevState).
 *
 * Moving countdowns on screen are a client concern: pass `serverNow` (this value) to useDemoNow()
 * (src/hooks/use-demo-now.js), which ticks from it with the real elapsed time. The server never trusts a client time.
 */
export function nowFor(settings) {
  if (!isDemo() || settings?.clock === 'real' || !settings?.now) return riyadhIso(Date.now())
  return settings.now
}
