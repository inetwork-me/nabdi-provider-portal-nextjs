'use client'

// Bookings › Calendar (map §2.3; Day 21:6900 / EN 35:13085, Week 21:8018 / 35:14624, Month 22:7990 / 35:16168).
// Toolbar (prev · Today · next, title; group-by Select; Day / Week / Month tabs), then the grid, then the legend
// (Day / Week) or the footnote (Month). State lives in the URL (?view=&date=&group=) so the server reads the store
// for exactly what is on screen. A block opens /bookings/:id (an awaiting request opens New requests); a Month cell
// opens that day in the Day view.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { useDemoNow } from '@/hooks/use-demo-now'
import { addDays, formatGregorian, formatHijri, fromHijri, hijriMonthName, toHijri } from '@/lib/dates'
import { CalendarLegend, CalendarToolbar, DayGrid, MonthGrid, WeekGrid } from '@/components/portal/booking-calendar'

const PATH = '/bookings/calendar'

/** Gregorian inside Arabic keeps Latin months and digits (brief §7): «13 Dec 2026», isolated LTR (U+2066 … U+2069). */
const greg = (iso, opts) => formatGregorian(iso, 'en', { month: 'short', ...opts })
const isolate = (text, locale) => (locale === 'ar' ? `\u2066${text}\u2069` : text)

function useTitles(data) {
  const locale = useLocale()
  const t = useTranslations('bookings.calendar.title')
  const { view, date } = data
  if (view === 'day') {
    const hijri = formatHijri(date, locale, { weekday: true })
    return { title: t('day', { hijri, gregorian: isolate(greg(date), locale) }), compact: hijri }
  }
  if (view === 'week') {
    const a = data.weekStart
    const b = addDays(a, 6)
    const ha = toHijri(a)
    const hb = toHijri(b)
    const from = ha.month === hb.month ? String(ha.day) : formatHijri(a, locale, { year: ha.year !== hb.year })
    const to = formatHijri(b, locale)
    const ga = new Date(`${a}T12:00:00Z`)
    const gb = new Date(`${b}T12:00:00Z`)
    const gFrom = ga.getUTCMonth() === gb.getUTCMonth() ? String(ga.getUTCDate()) : greg(a, { year: false })
    const gTo = greg(b, { year: false })
    // 768 (21:8389 / EN 35:15467): Hijri only, no year — «من 4 إلى 10 رجب» / "4–10 Rajab".
    const cFrom = ha.month === hb.month ? String(ha.day) : formatHijri(a, locale, { year: false })
    const cTo = formatHijri(b, locale, { year: false })
    return { title: t('week', { from, to, gFrom: isolate(gFrom, locale), gTo: isolate(gTo, locale) }), compact: t('weekCompact', { from: cFrom, to: cTo }) }
  }
  const { year, month } = data.hijri
  const first = fromHijri(year, month, 1)
  const last = addDays(fromHijri(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1, 1), -1)
  const hijri = `${hijriMonthName(month, locale)} ${year}`
  const g = (iso) => greg(iso).replace(/^\d+\s/, '')
  const gFrom = g(first)
  const gTo = g(last)
  return { title: gFrom === gTo ? `${hijri} · ${isolate(gFrom, locale)}` : t('month', { hijri, gFrom: isolate(gFrom, locale), gTo: isolate(gTo, locale) }), compact: hijri }
}

/** Riyadh "HH:MM" of the demo clock (the now line). */
const riyadhClock = (d) => {
  const m = (d.getUTCHours() * 60 + d.getUTCMinutes() + 180) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

export function CalendarView({ data }) {
  const locale = useLocale()
  const t = useTranslations('bookings.calendar')
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const { view, date, today, group } = data
  const now = useDemoNow(data.now, { stepMs: 30000 })
  const { title, compact } = useTitles(data)

  // ?doctor= (from the Schedule doctor page) stays while paging days / weeks; a group-by or view change drops it.
  const go = (next) => {
    const q = { view, date, group, doctor: data.doctor, ...next }
    if ('group' in next || 'view' in next) q.doctor = undefined
    const params = new URLSearchParams()
    if (q.view && q.view !== 'day') params.set('view', q.view)
    if (q.date && q.date !== today) params.set('date', q.date)
    if (q.group) params.set('group', q.group)
    if (q.doctor) params.set('doctor', q.doctor)
    const qs = params.toString()
    startTransition(() => router.push(qs ? `${PATH}?${qs}` : PATH, { scroll: false }))
  }

  const shift = (dir) => {
    if (view === 'day') return go({ date: addDays(date, dir) })
    if (view === 'week') return go({ date: addDays(date, dir * 7) })
    const { year, month } = data.hijri
    const m = month + dir
    const y = m < 1 ? year - 1 : m > 12 ? year + 1 : year
    return go({ date: fromHijri(y, ((m + 11) % 12) + 1, 1) })
  }

  // Group-by is per view (Day «حسب الطبيب», Week one clinic, Month «كل العيادات»): a view switch starts from its default.
  const clinicOptions = data.clinics.map((c) => ({ value: c.id, label: pick(c.name, locale) }))
  const options =
    view === 'day'
      ? [{ value: 'doctor', label: t('groupBy.doctor') }, ...clinicOptions]
      : view === 'month'
        ? [{ value: 'all', label: t('groupBy.all') }, ...clinicOptions]
        : clinicOptions

  const open = (b) => b?.href && startTransition(() => router.push(b.href))
  // v1.3 held suggested times read «محجوز لريان» / "Held for Rayan" (first name of the waiting patient).
  const localize = (list = []) =>
    list.map((b) => ({
      ...b,
      name: b.holdFor ? t('held', { first: pick(b.holdFor, locale).split(' ')[0] }) : b.name ? pick(b.name, locale) : undefined,
      service: b.service ? pick(b.service, locale) : undefined,
    }))
  const isToday = date === today || (view === 'week' && data.weekStart <= today && today <= addDays(data.weekStart, 6))
  const nowClock = isToday ? riyadhClock(now) : null

  return (
    <section aria-label={t('gridLabel')} aria-busy={pending || undefined} className="flex min-w-0 flex-col gap-6">
      <CalendarToolbar
        title={title}
        compactTitle={compact}
        view={view}
        onViewChange={(v) => go({ view: v, group: undefined })}
        onPrev={() => shift(-1)}
        onNext={() => shift(1)}
        onToday={() => go({ date: today })}
        groupBy={options.length ? { value: group ?? options[0].value, onChange: (g) => go({ group: g }), options } : undefined}
      />

      <div className={cn('flex min-w-0 flex-col gap-4 transition-opacity', pending && 'opacity-60')}>
        {view === 'day' && (
          <>
            <DayGrid
              label={title}
              closed={data.closed}
              doctors={data.doctors.map((d) => ({ id: d.id, name: pick(d.name, locale), specialty: pick(d.specialty, locale) }))}
              bookings={Object.fromEntries(Object.entries(data.blocks).map(([k, v]) => [k, localize(v)]))}
              now={nowClock}
              onSelect={open}
            />
            <CalendarLegend />
          </>
        )}
        {view === 'week' && (
          <>
            <WeekGrid
              label={title}
              weekStart={data.weekStart}
              today={today}
              closedWeekdays={data.closedWeekdays}
              bookings={Object.fromEntries(Object.entries(data.blocks).map(([k, v]) => [k, localize(v)]))}
              now={nowClock}
              onSelect={open}
            />
            <CalendarLegend />
          </>
        )}
        {view === 'month' && (
          <MonthGrid
            year={data.hijri.year}
            month={data.hijri.month}
            today={today}
            days={data.days}
            closedWeekdays={data.closedWeekdays}
            onSelectDay={(iso) => go({ view: 'day', date: iso, group: undefined })}
          />
        )}
      </div>
    </section>
  )
}
