'use client'

// Countdown chip (composition C1; Bookings › New requests 17:6255 / 17:6307, Dashboard › Awaiting your reply 56:5504,
// Pay at clinic 37:20988). Pill rounded-full px-2.5 py-1 gap-1, `timer-1` 14 at the logical start + Label xs.
// Tone by seconds left: > warnBelowSec → normal (muted) · ≤ warnBelowSec → warning · ≤ urgentBelowSec → destructive ·
// 0 → expired (destructive, `expiredLabel`). Figma is inconsistent about the thresholds (Bookings: 3:05 red but
// 8:15 amber; Dashboard: 12 min red), so both are props. Default = 15-min reply window: amber all along, red under 5 min.
// Ticks every second from `now` (pass DEMO "now" in ms; the component keeps the offset to the real clock so the
// first render is deterministic). The visible text is aria-hidden; a polite live region announces only minute
// changes and expiry (not every second).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

const TONE = {
  normal: 'bg-muted text-muted-foreground',
  warning: 'bg-warning-soft text-warning-soft-foreground',
  destructive: 'bg-destructive-soft text-destructive-soft-foreground',
}

// Arabic counted nouns with Latin digits: «دقيقة» · «دقيقتين» · «3 دقائق» · «11 دقيقة».
const AR_PLURAL = new Intl.PluralRules('ar')
const MIN_AR = { one: 'دقيقة', two: 'دقيقتين', few: 'دقائق', other: 'دقيقة' }
const SEC_AR = { one: 'ثانية', two: 'ثانيتين', few: 'ثواني', other: 'ثانية' }
function arUnit(n, forms) {
  const c = AR_PLURAL.select(n)
  if (c === 'one' || c === 'two') return forms[c]
  return `${n} ${c === 'few' ? forms.few : forms.other}`
}

const T = {
  // variant "left" (Bookings / Dashboard) and "expires" (payment code)
  left: { ar: (v) => `باقي ${v}`, en: (v) => `${v} left` },
  expires: { ar: (v) => `ينتهي بعد ${v}`, en: (v) => `Expires in ${v}` },
  expired: { ar: 'خلصت المهلة', en: "Time's up" },
  // minutes format: «باقي 12 د» · «باقي 1 س 5 د» / "12 min left" · "1 h 5 min left"
  min: { ar: (m) => `${m} د`, en: (m) => `${m} min` },
  hourMin: { ar: (h, m) => (m ? `${h} س ${m} د` : `${h} س`), en: (h, m) => (m ? `${h} h ${m} min` : `${h} h`) },
  lastMinute: { ar: 'باقي أقل من دقيقة', en: 'Less than a minute left' },
  sr: {
    ar: (m, s) => (m ? `باقي ${arUnit(m, MIN_AR)}${s ? ` و${arUnit(s, SEC_AR)}` : ''}` : `باقي ${arUnit(s, SEC_AR)}`),
    en: (m, s) => (m ? `${m} minute${m > 1 ? 's' : ''}${s ? ` ${s} seconds` : ''} left` : `${s} seconds left`),
  },
}

// v1.3 'hours' format (Patient to reply chip, brief §4): «باقي 21 ساعة» / "21 hours left"; under 2 h «باقي أقل من ساعتين».
const HOUR_AR = { one: 'ساعة', two: 'ساعتين', few: 'ساعات', other: 'ساعة' }
export function formatHoursLeft(sec, locale = 'ar') {
  const h = Math.floor(Math.max(0, sec) / 3600)
  if (h < 2) return locale === 'ar' ? 'باقي أقل من ساعتين' : 'Under 2 hours left'
  return locale === 'ar' ? `باقي ${arUnit(h, HOUR_AR)}` : `${h} hours left`
}

const toMs = (t) => (t instanceof Date ? t.getTime() : typeof t === 'string' ? new Date(t).getTime() : Number(t))

/** Seconds → "8:15" (mm:ss, minutes unpadded) or "12 د" / "1 س 5 د". */
export function formatCountdown(sec, locale = 'ar', format = 'clock') {
  const s = Math.max(0, Math.ceil(sec))
  if (format === 'clock') return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  const mins = Math.ceil(s / 60)
  if (mins < 60) return T.min[locale](mins)
  return T.hourMin[locale](Math.floor(mins / 60), mins % 60)
}

export function countdownTone(sec, { warnBelowSec = Infinity, urgentBelowSec = 300 } = {}) {
  if (sec <= 0) return 'expired'
  if (sec <= urgentBelowSec) return 'destructive'
  if (sec <= warnBelowSec) return 'warning'
  return 'normal'
}

/**
 * <CountdownChip deadline={ms|ISO|Date} now={ms|ISO|Date} />
 * format: 'clock' (mm:ss) | 'minutes' ("12 د"). variant: 'left' («باقي …») | 'expires' («ينتهي بعد …»).
 * warnBelowSec (default Infinity = always amber) · urgentBelowSec (default 300 = red under 5 min).
 * ticking (default true) · onExpire() once at 0 · expiredLabel (default «خلصت المهلة» / "Time's up").
 * icon (default `timer-1`; the payment code draws `clock`, 37:20988).
 */
export function CountdownChip({
  deadline,
  now,
  format = 'clock',
  variant = 'left',
  warnBelowSec = Infinity,
  urgentBelowSec = 300,
  ticking = true,
  onExpire,
  expiredLabel,
  icon = 'timer-1',
  className,
}) {
  const locale = useLocale()
  const end = toMs(deadline)
  const start = now == null ? end : toMs(now)
  const [tick, setTick] = React.useState({ base: start, value: start })
  // A new `now` prop resets the clock (derived, no effect needed).
  const current = tick.base === start ? tick.value : start

  // Keep the given "now" as the reference and advance it with the real clock.
  React.useEffect(() => {
    if (!ticking) return undefined
    const offset = start - Date.now()
    const id = setInterval(() => setTick({ base: start, value: Date.now() + offset }), 1000)
    return () => clearInterval(id)
  }, [start, ticking])

  const sec = Math.max(0, Math.ceil((end - current) / 1000))
  const tone = countdownTone(sec, { warnBelowSec, urgentBelowSec })
  const expired = tone === 'expired'

  const fired = React.useRef(false)
  React.useEffect(() => {
    if (expired && !fired.current) {
      fired.current = true
      onExpire?.()
    }
    if (!expired) fired.current = false
  }, [expired, onExpire])

  const hours = format === 'hours'
  const value = hours ? '' : formatCountdown(sec, locale, format)
  const text = expired ? (expiredLabel ?? T.expired[locale]) : hours ? formatHoursLeft(sec, locale) : T[variant][locale](value)
  // The live region holds minute-level text only, so it is announced once a minute (and at expiry), never every second.
  const mins = Math.floor(sec / 60)
  const srText = expired || hours ? text : T.sr[locale](mins, mins ? 0 : sec)
  const liveText = expired || hours ? text : mins ? T.sr[locale](mins, 0) : T.lastMinute[locale]

  return (
    <span
      data-slot="countdown-chip"
      data-tone={tone}
      role="timer"
      aria-label={srText}
      className={cn(
        'inline-flex h-7 w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 type-label-xs tabular-nums',
        TONE[expired ? 'destructive' : tone],
        className,
      )}
    >
      <Icon name={icon} size={14} />
      <span aria-hidden="true">
        {expired || format !== 'clock' ? (
          text
        ) : variant === 'left' && locale === 'en' ? (
          <>
            <bdi dir="ltr">{value}</bdi> left
          </>
        ) : (
          <>
            {T[variant][locale]('')}
            <bdi dir="ltr">{value}</bdi>
          </>
        )}
      </span>
      <span className="sr-only" aria-live="polite">
        {liveText}
      </span>
    </span>
  )
}
