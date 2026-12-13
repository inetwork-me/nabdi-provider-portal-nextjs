'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatGregorian, hijriMonthName, toHijri, weekdayName } from '@/lib/dates'
import { primaryRightmost } from '@/lib/reading-order'

const T = {
  ar: {
    upcoming: { badge: 'قادم', line: 'وصلك تذكير برسالة وواتساب', secondary: 'غيّر الموعد', primary: 'سجّل حضورك' },
    checkedIn: {
      badge: 'تم تسجيل حضورك',
      line: (q) => `دورك رقم ${q.position} · تقريباً ${q.minutes} دقيقة`,
      secondary: 'الاتجاهات',
      primary: 'اعرض الرمز',
    },
    completed: { badge: 'مكتمل', line: 'التقرير والوصفة جاهزة', secondary: 'عرض التقرير', primary: 'احجز مرة ثانية' },
    cancelled: { badge: 'ملغي', line: 'ألغيته · المبلغ بيرجع خلال من 5 إلى 7 أيام عمل', primary: 'احجز مرة ثانية' },
  },
  en: {
    upcoming: { badge: 'Upcoming', line: 'Reminder sent by SMS and WhatsApp', secondary: 'Reschedule', primary: 'Check in' },
    checkedIn: {
      badge: 'Checked in',
      line: (q) => `You're #${q.position} in line · about ${q.minutes} min`,
      secondary: 'Directions',
      primary: 'Show QR code',
    },
    completed: { badge: 'Completed', line: 'Report and prescription ready', secondary: 'View report', primary: 'Book again' },
    cancelled: { badge: 'Cancelled', line: 'Cancelled by you · refund in 5–7 working days', primary: 'Book again' },
  },
}

const TONE = { upcoming: 'info', checkedIn: 'success', completed: 'secondary', cancelled: 'destructive' }
const LINE_ICON = { upcoming: 'sms', completed: 'document-text', cancelled: 'wallet-money' }

/**
 * Appointment Card (Figma 38:734). status: 'upcoming' (38:404/38:448) · 'checkedIn' (38:492/38:535) ·
 * 'completed' (38:578/38:621) · 'cancelled' (38:664/38:699). 380×306, equal height per row (h-full, actions pinned bottom).
 * Date block (72 wide, primary-soft + primary text; cancelled = muted): Hijri day (Heading 3) + Hijri month + Gregorian date.
 * Info: status Badge Soft (info · success · secondary · destructive) · doctor (Label) · clinic line (Body sm muted) ·
 * clock + weekday · time. Status line (icon + Body sm muted) or, when checked in, the success-soft queue pill (profile-2-user).
 * Actions: secondary Outline + primary, primary rightmost in both languages; cancelled = one full-width primary.
 * iso = appointment date; time = localized time string ("4:30 PM" / «4:30 م»); queue = { position, minutes } when checked in.
 * statusLine overrides the built-in status line copy.
 */
export function AppointmentCard({
  status = 'upcoming',
  iso,
  time,
  doctor,
  clinic,
  queue = { position: 3, minutes: 15 },
  statusLine,
  onPrimary,
  onSecondary,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = (T[locale] ?? T.en)[status]
  const h = toHijri(iso)
  const cancelled = status === 'cancelled'
  const line = statusLine ?? (typeof t.line === 'function' ? t.line(queue) : t.line)
  const weekday = weekdayName(iso, locale, locale === 'ar' ? 'long' : 'short')

  const buttons = cancelled
    ? [
        <Button key="p" className="flex-1" onClick={onPrimary}>
          {t.primary}
        </Button>,
      ]
    : primaryRightmost(
        [
          <Button key="s" variant="outline" className="flex-1" onClick={onSecondary}>
            {t.secondary}
          </Button>,
          <Button key="p" className="flex-1" onClick={onPrimary}>
            {t.primary}
          </Button>,
        ],
        locale,
      )

  return (
    <div
      data-slot="appointment-card"
      data-status={status}
      className={cn(
        'flex h-full min-h-[306px] w-full max-w-[380px] flex-col gap-3 overflow-hidden rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm',
        className,
      )}
      {...props}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'flex w-[72px] shrink-0 flex-col items-center justify-center whitespace-nowrap rounded-lg px-1 py-2 text-center',
            cancelled ? 'bg-muted text-muted-foreground' : 'bg-primary-soft text-primary',
          )}
        >
          <span className="type-h3 tabular-nums">{h.day}</span>
          <span className="type-caption">{hijriMonthName(h.month, locale)}</span>
          <span className="type-caption">{formatGregorian(iso, locale, { year: false, month: 'short' })}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <Badge variant={TONE[status]} tone="soft">
            {t.badge}
          </Badge>
          <span className="type-label text-foreground">{doctor}</span>
          {clinic && <span className="type-body-sm text-muted-foreground">{clinic}</span>}
          <span className="flex items-center gap-1.5 type-body-sm text-foreground">
            <Icon name="clock" size={16} />
            <span>
              {weekday} · <bdi>{time}</bdi>
            </span>
          </span>
        </div>
      </div>
      {status === 'checkedIn' ? (
        <div className="flex w-full items-center gap-1.5 rounded-md bg-success-soft px-2.5 py-1.5 type-label-sm text-success-soft-foreground">
          <Icon name="profile-2-user" size={16} />
          <span>{line}</span>
        </div>
      ) : (
        <div className="flex items-center gap-1.5 type-body-sm text-muted-foreground">
          <Icon name={LINE_ICON[status]} size={16} />
          <span>{line}</span>
        </div>
      )}
      <div className="flex-1" />
      <div className="flex w-full gap-2">{buttons}</div>
    </div>
  )
}
