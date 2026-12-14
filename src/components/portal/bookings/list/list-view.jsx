'use client'

// List tab body (18:5994 / EN 33:13108; WAVE2_MAP §2.2). DS FilterBar (search · clinic Select · period Select ·
// status Select · reset; channel chips + Clear all + count), DataTable (Patient · Doctor · Time · Status · Amount · ⋯),
// footer «عرض 8 من 78 حجز» + Pager (8 per page, page count from the data). A row opens /bookings/:id; the ⋯ menu
// (not drawn — map suggestion) opens the booking, Reschedule or Cancel.
// DS gap: there is no range date picker, so the period trigger is a Select of week presets (Sunday-first weeks).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { addDays, hijriMonthName, toHijri } from '@/lib/dates'
import { dayOf, listBadgeStatus } from '@/lib/domain/bookings'
import { weekStart } from '@/lib/domain/settlement'
import { formatMoney } from '@/lib/money'
import { pick } from '@/lib/format'
import { useRouter } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Empty } from '@/components/ui/empty'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { StatusBadge } from '@/components/portal/status-badge'
import { useAllowed } from '../requests/gated-button'
import { initialsOf, nameOf, useBookingFormat } from '../requests/format'
import { RescheduleDialog } from '../detail/reschedule-dialog'
import { CancelDialog } from '../detail/cancel-dialog'

const PAGE = 8
const CHANNELS = ['nabdi', 'online', 'walkin']
const STATUSES = ['confirmed', 'checked-in', 'waiting', 'no-show', 'cancelled', 'rescheduled']
const DEFAULTS = { q: '', clinic: 'all', range: 'week', status: 'all', channels: CHANNELS }

/** «4–10 رجب» / "4–10 Rajab" (or «28 جمادى الآخرة – 4 رجب»). */
function hijriSpan(from, to, locale) {
  const a = toHijri(from)
  const b = toHijri(to)
  if (from === to) return `${a.day} ${hijriMonthName(a.month, locale)}`
  if (a.month === b.month) return `\u2066${a.day}–${b.day}\u2069 ${hijriMonthName(b.month, locale)}`
  return `${a.day} ${hijriMonthName(a.month, locale)} – ${b.day} ${hijriMonthName(b.month, locale)}`
}

function FilterSelect({ value, onValueChange, label, options, className }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function ListView({ rows, serverNow }) {
  const t = useTranslations('bookings')
  const tl = useTranslations('bookings.list')
  const f = useBookingFormat()
  const { locale } = f
  const router = useRouter()
  const canChange = useAllowed('reschedule-cancel')
  const [filters, setFilters] = React.useState(DEFAULTS)
  const [page, setPage] = React.useState(1)
  const [dialog, setDialog] = React.useState(null) // { kind: 'reschedule'|'cancel', booking }
  const set = (patch) => {
    setFilters((x) => ({ ...x, ...patch }))
    setPage(1)
  }

  const today = dayOf(serverNow)
  const ranges = React.useMemo(() => {
    const w = weekStart(today)
    const r = {
      today: [today, today],
      week: [w, addDays(w, 6)],
      nextWeek: [addDays(w, 7), addDays(w, 13)],
      all: [null, null],
    }
    return Object.fromEntries(Object.entries(r).map(([k, [a, b]]) => [k, { from: a, to: b, label: a ? tl(`range.${k}`, { d: hijriSpan(a, b, locale) }) : tl('range.all') }]))
  }, [today, tl, locale])

  const clinics = React.useMemo(() => {
    const m = new Map()
    for (const r of rows) if (r.clinic && !m.has(r.clinic.id)) m.set(r.clinic.id, r.clinic)
    return [...m.values()]
  }, [rows])

  const q = filters.q.trim().toLowerCase()
  const range = ranges[filters.range]
  const filtered = rows.filter((r) => {
    const d = dayOf(r.startsAt)
    if (range.from && (d < range.from || d > range.to)) return false
    if (filters.clinic !== 'all' && r.clinicId !== filters.clinic) return false
    if (filters.status !== 'all' && listBadgeStatus(r) !== filters.status) return false
    if (filters.channels.length && !filters.channels.includes(r.channel)) return false
    if (q) {
      const hay = [r.id, pick(r.patient?.name, 'ar'), pick(r.patient?.name, 'en'), r.patient?.fileNo].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pageCount)
  const shown = filtered.slice((current - 1) * PAGE, current * PAGE)

  const columns = [
    {
      key: 'patient',
      header: tl('cols.patient'),
      mobile: 'title',
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar size="sm" initials={initialsOf(r.patient, locale)} />
          <TwoLine value={nameOf(r.patient, locale)} caption={`${pick(r.service, locale)} · ${t(`channel.via.${r.channel}`)}`} />
        </div>
      ),
    },
    { key: 'doctor', header: tl('cols.doctor'), mobile: 'meta', cell: (r) => <span className="type-body-sm text-foreground">{pick(r.doctor?.name, locale)}</span> },
    { key: 'time', header: tl('cols.time'), mobile: 'meta', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.when(r.startsAt)}</span> },
    { key: 'status', header: tl('cols.status'), mobile: 'status', cell: (r) => <StatusBadge row={r} /> },
    {
      key: 'amount',
      header: tl('cols.amount'),
      align: 'end',
      mobile: 'amount',
      cell: (r) => <span className="whitespace-nowrap type-label text-foreground tabular-nums">{formatMoney(r.priceHalalas ?? 0, locale)}</span>,
    },
  ]

  const rowActions = (r) => {
    const open = ['confirmed', 'rescheduled'].includes(r.status) && !r.checkedInAt
    return (
      <ResponsiveMenu
        title={tl('rowMenu', { id: r.id })}
        trigger={
          <Button variant="ghost" size="icon-sm" aria-label={tl('rowMenu', { id: r.id })}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={[
          { key: 'open', label: tl('menu.open'), icon: 'eye', onSelect: () => router.push(`/bookings/${r.id}`) },
          { key: 'reschedule', label: tl('menu.reschedule'), icon: 'calendar', disabled: !open || !canChange, onSelect: () => setDialog({ kind: 'reschedule', booking: r }) },
          { key: 'cancel', label: tl('menu.cancel'), icon: 'close-circle', variant: 'destructive', disabled: !open || !canChange, onSelect: () => setDialog({ kind: 'cancel', booking: r }) },
        ]}
      />
    )
  }

  const reset = () => {
    setFilters(DEFAULTS)
    setPage(1)
  }

  return (
    <>
      <FilterBar
        search={{ value: filters.q, onChange: (e) => set({ q: e.target.value }), placeholder: tl('search'), shortcut: false }}
        controls={[
          <FilterSelect
            key="clinic"
            label={tl('clinicLabel')}
            value={filters.clinic}
            onValueChange={(v) => set({ clinic: v })}
            options={[{ value: 'all', label: tl('clinicAll') }, ...clinics.map((c) => ({ value: c.id, label: pick(c.specialty, locale) || pick(c.name, locale) }))]}
            className="w-full md:w-[180px]"
          />,
          <FilterSelect
            key="range"
            label={tl('range.label')}
            value={filters.range}
            onValueChange={(v) => set({ range: v })}
            options={Object.entries(ranges).map(([value, r]) => ({ value, label: r.label }))}
            className="w-full md:w-[200px]"
          />,
          <FilterSelect
            key="status"
            label={tl('statusLabel')}
            value={filters.status}
            onValueChange={(v) => set({ status: v })}
            options={[{ value: 'all', label: tl('statusAll') }, ...STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))]}
            className="w-full md:w-[160px]"
          />,
        ]}
        onReset={reset}
        results={f.bookings(filtered.length)}
        chips={filters.channels.map((c) => ({ key: c, label: t(`channel.${c}`), onRemove: () => set({ channels: filters.channels.filter((x) => x !== c) }) }))}
        onClearAll={() => set({ channels: [] })}
      />

      <DataTable
        columns={columns}
        rows={shown}
        rowHref={(r) => `/bookings/${r.id}`}
        rowLabel={(r) => `${nameOf(r.patient, locale)} · ${r.id}`}
        rowActions={rowActions}
        actionsHeader={tl('cols.actions')}
        caption={tl('caption')}
        empty={
          <Empty
            icon="calendar-1"
            title={tl('empty.title')}
            description={tl('empty.body')}
            action={
              <Button variant="outline" onClick={reset}>
                <Icon name="refresh" size={16} />
                {tl('empty.action')}
              </Button>
            }
          />
        }
      />

      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="type-body-sm text-muted-foreground">{tl('showing', { shown: String(shown.length), total: f.bookings(filtered.length) })}</span>
          <Pager page={current} pageCount={pageCount} onPageChange={setPage} />
        </div>
      )}

      <RescheduleDialog booking={dialog?.kind === 'reschedule' ? dialog.booking : null} serverNow={serverNow} onOpenChange={(o) => !o && setDialog(null)} />
      <CancelDialog booking={dialog?.kind === 'cancel' ? dialog.booking : null} onOpenChange={(o) => !o && setDialog(null)} />
    </>
  )
}
