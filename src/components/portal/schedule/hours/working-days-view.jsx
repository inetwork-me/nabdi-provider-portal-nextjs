'use client'

// Schedule › Working days (AR 2005:55 · 768 2005:2939 · EN 2016:6925 · 768 2016:7843; map §2.1, §5.1).
// Branch row (Select w220 + hint) · two columns gap 16 (items-start): the week card (flex-1) and a 340 side column
// (Week summary + Special hours). AR: week card on the right; EN: on the left (DOM order + dir).
// Week card: muted head (Day 96 · Open 48 · From · To · Break · Capacity 88), 7 rows Sunday first (Switch sm,
// time Selects, capacity Input), closed rows muted «مغلق · ما نستقبل مواعيد», foot note.
// < 1024 (768 frames): one column (week → summary → special hours); Break column dropped; From/To merged under
// «الساعات» as [from] «إلى» [to].
// The page-top «احفظ التغييرات» saves the form (save-working-days → toast T1). Read-only for doctors (D: working-days
// doctor 'read'): controls disabled, Save disabled with the forbidden tooltip (route top).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { addDays, weekdayName } from '@/lib/dates'
import { CAPACITY_RANGE, timeOptions, toMin, weekSummary } from '@/lib/domain/availability'
import { notify } from '@/components/nabdi/notify'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { Icon } from '@/components/icons'
import { ScheduleTop } from './schedule-top'
import { BranchSelect } from './branch-select'
import { SpecialHoursDialog } from './special-hours-dialog'
import { count, timeLabel, hijriDayLabel } from './format'

const SUNDAY = '2026-12-13'
const TIMES = timeOptions()
const NONE = 'none'
const DEFAULT_OPEN = { from: '08:00', to: '16:00' } // map §5.1: switching a day on restores the morning preset

const toRows = (days) =>
  [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    const d = days.find((x) => x.weekday === weekday) ?? { weekday, open: false }
    return {
      weekday,
      open: Boolean(d.open),
      from: d.from ?? DEFAULT_OPEN.from,
      to: d.to ?? DEFAULT_OPEN.to,
      breakAt: d.breakAt ?? null,
      capacity: String(d.capacityPerHour ?? 2),
    }
  })

const capOk = (v) => {
  const n = Number(v)
  return /^\d+$/.test(String(v)) && n >= CAPACITY_RANGE.min && n <= CAPACITY_RANGE.max
}
const rowOk = (r) =>
  !r.open || (toMin(r.from) < toMin(r.to) && capOk(r.capacity) && (!r.breakAt || (toMin(r.breakAt) >= toMin(r.from) && toMin(r.breakAt) + 30 <= toMin(r.to))))

/** data = workingDaysFor(s, { branchId }); today: ISO. */
export function WorkingDaysView({ data, today }) {
  const locale = useLocale()
  const t = useTranslations('schedule.workingDays')
  const tt = useTranslations('schedule.toasts.week')
  const { run, pending } = useModuleAction('schedule')
  const [rows, setRows] = React.useState(() => toRows(data.days))
  const [tried, setTried] = React.useState(false)
  const [period, setPeriod] = React.useState(null)
  // A save (here or in a dialog) rewrote the stored week: the form starts again from it, open dialogs stay as they are.
  const stamp = data.schedule?.updatedAt ?? ''
  const [loaded, setLoaded] = React.useState(stamp)
  if (loaded !== stamp) {
    setLoaded(stamp)
    setRows(toRows(data.days))
    setTried(false)
  }
  const branch = data.branches.find((b) => b.id === data.branchId)
  const ro = !data.canEdit

  const set = (weekday, patch) => setRows((xs) => xs.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)))
  const summary = weekSummary({
    days: rows.map((r) => ({ ...r, capacityPerHour: capOk(r.capacity) ? Number(r.capacity) : 0, breakMin: 30 })).filter((r) => rowOk(r)),
  })
  const dayName = (weekday) => weekdayName(addDays(SUNDAY, weekday), locale, 'long')

  const save = async () => {
    setTried(true)
    const bad = rows.find((r) => !rowOk(r))
    if (bad) {
      notify.error(capOk(bad.capacity) ? t('invalidRow', { day: dayName(bad.weekday) }) : t('invalidCapacity', { min: String(CAPACITY_RANGE.min), max: String(CAPACITY_RANGE.max) }))
      return
    }
    await run(
      'save-working-days',
      {
        branchId: data.branchId,
        days: rows.map((r) => ({ weekday: r.weekday, open: r.open, from: r.from, to: r.to, breakAt: r.breakAt, capacityPerHour: Number(r.capacity) })),
      },
      { success: [tt('hours'), tt('hoursBody')] },
    )
  }

  const timeOpts = TIMES.map((v) => ({ value: v, label: timeLabel(v, locale) }))
  const breakOpts = (r) => [
    { value: NONE, label: t('noBreak') },
    ...TIMES.filter((v) => toMin(v) >= toMin(r.from) && toMin(v) + 30 <= toMin(r.to)).map((v) => ({ value: v, label: timeLabel(v, locale) })),
  ]
  const grid = 'grid grid-cols-[84px_40px_minmax(0,1fr)_72px] items-center gap-3 lg:grid-cols-[96px_48px_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_88px]'

  return (
    <>
      <ScheduleTop overrides={{ primary: { onClick: save, loading: pending, disabled: pending } }} />
      <div data-tour="hours-branch" className="flex flex-wrap items-center gap-3">
        <BranchSelect branches={data.branches} value={data.branchId} />
        <p className="type-body-sm text-muted-foreground">{t('branchHint')}</p>
      </div>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        {/* Week card */}
        <Card className="min-w-0 flex-1 gap-0 overflow-hidden p-0 md:p-0">
          <div className={cn(grid, 'bg-muted px-5 py-3 type-label-xs text-muted-foreground')} aria-hidden="true">
            <span>{t('head.day')}</span>
            <span>{t('head.open')}</span>
            <span className="lg:hidden">{t('head.hours')}</span>
            <span className="max-lg:hidden">{t('head.from')}</span>
            <span className="max-lg:hidden">{t('head.to')}</span>
            <span className="max-lg:hidden">{t('head.break')}</span>
            <span>{t('head.capacity')}</span>
          </div>
          <ul>
            {rows.map((r, i) => {
              const day = dayName(r.weekday)
              const invalid = tried && !rowOk(r)
              return (
                <li key={r.weekday} data-weekday={r.weekday} data-tour={i === 0 ? 'hours-day' : undefined} className={cn(grid, 'border-t border-border px-5 py-3', r.open ? 'min-h-[61px]' : 'min-h-12 bg-muted')}>
                  <span className={cn('type-label-sm', r.open ? 'text-foreground' : 'text-muted-foreground')}>{day}</span>
                  {/* Figma 2005:55: the Open switch sits at the END of its cell, next to the From select. */}
                  <span className="flex items-center justify-end">
                    <Switch
                      size="sm"
                      checked={r.open}
                      disabled={ro}
                      onCheckedChange={(v) => set(r.weekday, { open: v })}
                      data-tour={r.weekday === data.days.find((d) => !d.open)?.weekday ? 'hours-closed' : undefined}
                      aria-label={t('aria.open', { day })}
                    />
                  </span>
                  {r.open ? (
                    <>
                      <div className="flex min-w-0 items-center gap-2 lg:contents">
                        <ResponsiveSelect
                          value={r.from}
                          onValueChange={(v) => set(r.weekday, { from: v })}
                          options={timeOpts}
                          disabled={ro}
                          invalid={invalid}
                          aria-label={t('aria.from', { day })}
                          className="min-w-0 flex-1"
                        />
                        <span className="shrink-0 type-caption text-muted-foreground lg:hidden">{t('toWord')}</span>
                        <ResponsiveSelect
                          value={r.to}
                          onValueChange={(v) => set(r.weekday, { to: v })}
                          options={timeOpts}
                          disabled={ro}
                          invalid={invalid}
                          aria-label={t('aria.to', { day })}
                          className="min-w-0 flex-1"
                        />
                      </div>
                      <div className="min-w-0 max-lg:hidden">
                        <ResponsiveSelect
                          value={r.breakAt ?? NONE}
                          onValueChange={(v) => set(r.weekday, { breakAt: v === NONE ? null : v })}
                          options={breakOpts(r)}
                          disabled={ro}
                          aria-label={t('aria.break', { day })}
                          className="w-full"
                        />
                      </div>
                      <Input
                        inputMode="numeric"
                        autoComplete="off"
                        value={r.capacity}
                        disabled={ro}
                        onChange={(e) => set(r.weekday, { capacity: e.target.value.replace(/[^\d]/g, '').slice(0, 2) })}
                        data-tour={i === 0 ? 'hours-capacity' : undefined}
                        aria-invalid={(tried && !capOk(r.capacity)) || undefined}
                        aria-label={t('aria.capacity', { day })}
                        className="tabular-nums"
                      />
                    </>
                  ) : (
                    <span className="col-span-2 type-body-sm text-muted-foreground lg:col-span-4">{t('closedRow')}</span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="border-t border-border px-5 py-3 type-caption text-muted-foreground">{t('foot')}</p>
        </Card>

        {/* Side column */}
        <div className="flex w-full shrink-0 flex-col gap-4 lg:w-[340px]">
          <Card data-tour="hours-summary" className="gap-3">
            <h2 className="type-title text-foreground">{t('summary.title')}</h2>
            <dl className="flex flex-col gap-3">
              {[
                ['openDays', t('summary.openDaysValue', count(summary.openDays))],
                ['hours', t('summary.hoursValue', count(summary.hours))],
                ['slots', t('summary.slotsValue', count(summary.slots))],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4">
                  <dt className="type-body-sm text-muted-foreground">{t(`summary.${k}`)}</dt>
                  <dd className="type-label-sm tabular-nums text-foreground" aria-live="polite">
                    {v}
                  </dd>
                </div>
              ))}
            </dl>
            <Alert variant="info">
              <AlertTitle>{t('summary.applyNote')}</AlertTitle>
            </Alert>
          </Card>

          <Card data-tour="hours-special" className="gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="type-title text-foreground">{t('special.title')}</h2>
              <GatedButton data-tour="hours-special-add" flow="working-days" variant="outline" size="sm" onClick={() => setPeriod({})}>
                <Icon name="add" size={16} />
                {t('special.add')}
              </GatedButton>
            </div>
            {data.specials.length ? (
              <ul className="flex flex-col gap-2">
                {data.specials.map((p, i) => {
                  const name = pick(p.name, locale)
                  return (
                    <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3.5 py-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="type-label-sm text-foreground">{name}</span>
                        <span className="type-caption text-muted-foreground">
                          {t('special.sub', {
                            from: hijriDayLabel(p.from, locale, { weekday: false }),
                            opens: timeLabel(p.opens, locale),
                            closes: timeLabel(p.closes, locale),
                          })}
                        </span>
                      </div>
                      <GatedButton data-tour={i === 0 ? 'hours-special-edit' : undefined} flow="working-days" variant="outline" size="sm" onClick={() => setPeriod(p)} aria-label={t('special.editAria', { name })}>
                        {t('special.edit')}
                      </GatedButton>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="type-body-sm text-muted-foreground">{t('special.empty')}</p>
            )}
          </Card>
        </div>
      </div>
      <SpecialHoursDialog period={period} onOpenChange={(o) => !o && setPeriod(null)} branch={branch} today={today} />
    </>
  )
}
