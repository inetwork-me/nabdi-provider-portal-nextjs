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

/**
 * session: planDetail().sessions[i] ({ no, date, time, status, confirmedAt, caption, practitioner }).
 * showPractitioner (default true) · trailing: node after the badge (e.g. a ⋯ menu).
 * time: where the time goes (Figma 2028:3478) — 'title' «4 رجب · 9:30 ص» (default) · 'caption' at the end of the
 * caption «ماجد السبيعي · 9:30 ص» (upcoming rows) · 'none' (done rows show the date only).
 * dateLabel: word before the time on the title line, e.g. «4 رجب · اليوم 9:30 ص» / "4 Rajab · Today 9:30 AM".
 * timeInCaption: legacy alias of time="caption".
 * vehicleCode (v1.2, Figma 2028:3478): the session visit's vehicle; the title line ends «· HC-03» (LTR isolate).
 */
export function SessionRow({ session, showPractitioner = true, time, timeInCaption = false, dateLabel, vehicleCode, trailing, className }) {
  const locale = useLocale()
  const tone = SESSION_TONE[session.status] ?? 'muted'
  const caption = pick(session.caption, locale)
  const where = session.time ? (time ?? (timeInCaption ? 'caption' : 'title')) : 'none'
  const captionParts = [caption, showPractitioner ? pick(session.practitioner?.name, locale) : null].filter(Boolean)
  return (
    <div data-session={session.no} aria-current={session.current ? 'step' : undefined} className={cn('flex min-h-11 items-center gap-3 py-2.5', className)}>
      <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full type-label-sm tabular-nums', CIRCLE[tone])} dir="ltr">
        {session.no}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="type-label-sm text-foreground">
          {formatHijri(session.date, locale, { year: false })}
          {where === 'title' ? (
            <>
              {' · '}
              {dateLabel ? `${dateLabel} ` : null}
              <Time12 hhmm={session.time} locale={locale} />
            </>
          ) : null}
          {vehicleCode ? (
            <>
              {' · '}
              <bdi dir="ltr">{vehicleCode}</bdi>
            </>
          ) : null}
        </span>
        {(captionParts.length > 0 || where === 'caption') && (
          <span className="truncate type-caption text-muted-foreground">
            {captionParts.join(' · ')}
            {where === 'caption' ? (
              <>
                {captionParts.length ? ' · ' : ''}
                <Time12 hhmm={session.time} locale={locale} />
              </>
            ) : null}
          </span>
        )}
      </div>
      <SessionStatusBadge status={session.status} confirmed={Boolean(session.confirmedAt)} />
      {trailing}
    </div>
  )
}
