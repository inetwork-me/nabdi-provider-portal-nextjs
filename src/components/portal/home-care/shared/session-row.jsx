// One care-plan session row (Plan detail «الجلسات», Visit detail plan card): number circle (tone by status: done
// success-soft · in session primary-soft · on hold warning-soft · missed destructive-soft · others muted), Hijri date +
// LTR time, optional caption, practitioner name, status badge at the end. Row separators come from the parent list
// (divide-y). Server and client safe.
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { SESSION_TONE } from '@/lib/domain/homecare'
import { SessionStatusBadge } from './badges'

const CIRCLE = {
  success: 'bg-success/10 text-success',
  primary: 'bg-primary/10 text-primary',
  warning: 'bg-warning/10 text-warning',
  destructive: 'bg-destructive/10 text-destructive',
  muted: 'bg-muted text-muted-foreground',
}

/** 12-h time «9:30 ص» / "9:30 AM" from 'HH:MM' (Latin digits). */
export function time12(hhmm, locale) {
  if (!hhmm) return ''
  const [h, m] = String(hhmm).split(':').map(Number)
  const suffix = h < 12 ? (locale === 'ar' ? 'ص' : 'AM') : locale === 'ar' ? 'م' : 'PM'
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`
}

/**
 * session: planDetail().sessions[i] ({ no, date, time, status, confirmedAt, caption, practitioner }).
 * showPractitioner (default true) · trailing: node after the badge (e.g. a ⋯ menu).
 * timeInCaption: put the time in the caption instead of the date line (Figma: upcoming rows).
 * dateLabel: replaces the Hijri date on the date line (e.g. «اليوم»).
 */
/** Only the digits are LTR, so «ص/م» stays after the number in Arabic. */
export function Time12({ hhmm, locale }) {
  const [num, suffix] = time12(hhmm, locale).split(' ')
  if (!num) return null
  return (
    <>
      <span dir="ltr" className="tabular-nums">{num}</span> {suffix}
    </>
  )
}

export function SessionRow({ session, showPractitioner = true, timeInCaption = false, dateLabel, trailing, className }) {
  const locale = useLocale()
  const tone = SESSION_TONE[session.status] ?? 'muted'
  const caption = pick(session.caption, locale)
  return (
    <div data-session={session.no} aria-current={session.current ? 'step' : undefined} className={cn('flex min-h-11 items-center gap-3 py-3', className)}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full type-label-sm tabular-nums', CIRCLE[tone])} dir="ltr">
        {session.no}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label-sm text-foreground">
          {dateLabel ?? formatHijri(session.date, locale, { year: false })}
          {!timeInCaption && session.time ? <> · <Time12 hhmm={session.time} locale={locale} /></> : null}
        </span>
        {(caption || (showPractitioner && session.practitioner) || (timeInCaption && session.time)) && (
          <span className="truncate type-caption text-muted-foreground">
            {timeInCaption && session.time ? <><Time12 hhmm={session.time} locale={locale} />{caption || session.practitioner ? ' · ' : ''}</> : null}
            {[caption, showPractitioner ? pick(session.practitioner?.name, locale) : null].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>
      <SessionStatusBadge status={session.status} confirmed={Boolean(session.confirmedAt)} />
      {trailing}
    </div>
  )
}
