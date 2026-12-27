'use client'

// List tab body (18:5994 / EN 33:13108; WAVE2_MAP §2.2). DS FilterBar (search with the drawn ⌘K hint · clinic Select ·
// period Select · status Select · channel Select · reset; one chip per dropdown that isn't on its default + Clear all +
// count; user fix 2026-12-17: the drawn channel chips read as filters but weren't the dropdowns' choices), DataTable (Patient · Doctor · Time ·
// Status · Amount · ⋯), footer «عرض 8 من 78 حجز» + Pager. The server filters and pages (URL state, list-params.js);
// below lg (768 frame 18:6784 / 33:14278) the bar is search + filter icon button and the table keeps Patient · Time ·
// Status. The header search owns ⌘K; this one only shows the hint as drawn. A row opens /bookings/:id; the ⋯ menu
// (not drawn — map suggestion) opens the booking, Reschedule or Cancel (v1.3: the «Cancel with options» dialog; a
// booking waiting for the patient gets Withdraw / Cancel now).
// DS gap: there is no range date picker, so the period trigger is a Select of week presets (Sunday-first weeks).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { hijriMonthName, toHijri } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Empty } from '@/components/ui/empty'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { StatusBadge } from '@/components/portal/status-badge'
import { useAllowed } from '../requests/gated-button'
import { initialsOf, nameOf, useBookingFormat } from '../requests/format'
import { RescheduleDialog } from '../detail/reschedule-dialog'
import { CancelOptionsDialog } from '../detail/cancel-options-dialog'
import { WithdrawOfferAlert } from '../detail/withdraw-offer-alert'
import { LIST_CHANNELS, LIST_STATUSES, listQuery, listRanges } from './list-params'

/** «4–10 رجب» / "4–10 Rajab" (or «28 جمادى الآخرة – 4 رجب»). */
function hijriSpan(from, to, locale) {
  const a = toHijri(from)
  const b = toHijri(to)
  if (from === to) return `${a.day} ${hijriMonthName(a.month, locale)}`
  if (a.month === b.month) return `\u2066${a.day}–${b.day}\u2069 ${hijriMonthName(b.month, locale)}`
  return `${a.day} ${hijriMonthName(a.month, locale)} – ${b.day} ${hijriMonthName(b.month, locale)}`
}

function FilterSelect({ value, onValueChange, label, options, className, tour }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger data-tour={tour} aria-label={label} className={className}>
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

export function ListView({ data, filters, serverNow }) {
  const t = useTranslations('bookings')
  const tl = useTranslations('bookings.list')
  const f = useBookingFormat()
  const { locale } = f
  const router = useRouter()
  const pathname = usePathname()
  const canChange = useAllowed('reschedule-cancel')
  const [pending, startTransition] = React.useTransition()
  const [dialog, setDialog] = React.useState(null) // { kind: 'reschedule'|'cancel'|'cancelNow'|'withdraw', booking }
  const to = useTranslations('bookings.offers.waiting')
  const canOffer = useAllowed('offer-time-booking')
  // The search box types locally and writes the URL after a short pause; null = show the URL's value.
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])

  const go = (next, { replace = false } = {}) => {
    const qs = listQuery({ ...filters, page: 1, ...next })
    const href = qs ? `${pathname}?${qs}` : pathname
    startTransition(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })))
  }
  const set = (patch) => go(patch)
  const onSearch = (e) => {
    const v = e.target.value
    setDraft(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go({ q: v }, { replace: true }), 300)
  }

  const ranges = React.useMemo(() => {
    const r = listRanges(serverNow)
    return Object.fromEntries(
      Object.entries(r).map(([k, { from, to }]) => [k, { from, to, label: from ? tl(`range.${k}`, { d: hijriSpan(from, to, locale) }) : tl('range.all') }]),
    )
  }, [serverNow, tl, locale])

  const { rows, total, page, pages, facets } = data

  const columns = [
    {
      key: 'patient',
      header: tl('cols.patient'),
      mobile: 'title',
      cell: (r) => (
        <div data-tour={r.id === rows[0]?.id ? 'booking-row' : undefined} className="flex min-w-0 items-center gap-3">
          <Avatar size="sm" initials={initialsOf(r.patient, locale)} />
          <TwoLine value={nameOf(r.patient, locale)} caption={`${pick(r.service, locale)} · ${t(`channel.via.${r.channel}`)}`} />
        </div>
      ),
    },
    { key: 'doctor', header: tl('cols.doctor'), mobile: 'meta', hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-foreground">{pick(r.doctor?.name, locale)}</span> },
    { key: 'time', header: tl('cols.time'), mobile: 'meta', cell: (r) => <span className="whitespace-nowrap type-body-sm text-foreground">{f.when(r.startsAt)}</span> },
    {
      key: 'status',
      header: tl('cols.status'),
      mobile: 'status',
      cell: (r) => (
        <span data-tour={r.id === rows[0]?.id ? 'offer-row-status' : undefined} className="inline-flex">
          <StatusBadge row={r} />
        </span>
      ),
    },
    {
      key: 'amount',
      header: tl('cols.amount'),
      // Start-aligned as drawn (18:5994 / EN 33:13108).
      align: 'start',
      mobile: 'amount',
      hideBelow: 'lg',
      cell: (r) => <span className="whitespace-nowrap type-label text-foreground tabular-nums">{formatMoney(r.priceHalalas ?? 0, locale)}</span>,
    },
  ]

  const rowActions = (r) => {
    const open = ['confirmed', 'rescheduled'].includes(r.status) && !r.checkedInAt
    // v1.3: a booking waiting for the patient's answer offers Withdraw / Cancel now instead of Reschedule / Cancel.
    const waiting = r.status === 'awaiting-patient'
    const items = waiting
      ? [
          { key: 'open', label: tl('menu.open'), icon: 'eye', onSelect: () => router.push(`/bookings/${r.id}`) },
          { key: 'withdraw', label: to('withdraw'), icon: 'refresh', disabled: !canOffer, onSelect: () => setDialog({ kind: 'withdraw', booking: r }) },
          { key: 'cancelNow', label: to('cancelNow'), icon: 'close-circle', variant: 'destructive', disabled: !canChange, onSelect: () => setDialog({ kind: 'cancelNow', booking: r }) },
        ]
      : [
          { key: 'open', label: tl('menu.open'), icon: 'eye', onSelect: () => router.push(`/bookings/${r.id}`) },
          { key: 'reschedule', label: tl('menu.reschedule'), icon: 'calendar', disabled: !open || !canChange, onSelect: () => setDialog({ kind: 'reschedule', booking: r }) },
          { key: 'cancel', label: tl('menu.cancel'), icon: 'close-circle', variant: 'destructive', disabled: !open || !canChange, onSelect: () => setDialog({ kind: 'cancel', booking: r }), dataTour: 'bk-cancel-item' },
        ]
    return (
      <ResponsiveMenu
        title={tl('rowMenu', { id: r.id })}
        trigger={
          <Button variant="outline" size="icon-sm" aria-label={tl('rowMenu', { id: r.id })}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={items}
      />
    )
  }

  const reset = () => {
    clearTimeout(timer.current)
    setDraft(null)
    go({ q: '', clinic: 'all', range: 'week', status: 'all', channels: LIST_CHANNELS })
  }

  // One option list per dropdown, shared by the Select and its chip.
  const clinicOptions = [{ value: 'all', label: tl('clinicAll') }, ...facets.clinics.map((c) => ({ value: c.id, label: pick(c.specialty, locale) || pick(c.name, locale) }))]
  const rangeOptions = Object.entries(ranges).map(([value, r]) => ({ value, label: r.label }))
  const statusOptions = [{ value: 'all', label: tl('statusAll') }, ...LIST_STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))]
  const channelOptions = [{ value: 'all', label: tl('channelAll') }, ...LIST_CHANNELS.map((c) => ({ value: c, label: t(`channel.${c}`) }))]
  // The channel dropdown picks one channel (or all); an old link with two channels reads as «all».
  const channel = filters.channels.length === 1 ? filters.channels[0] : 'all'
  const chips = filterChips([
    { key: 'clinic', value: filters.clinic, defaultValue: 'all', options: clinicOptions, onRemove: () => set({ clinic: 'all' }) },
    { key: 'range', value: filters.range, defaultValue: 'week', options: rangeOptions, onRemove: () => set({ range: 'week' }) },
    { key: 'status', value: filters.status, defaultValue: 'all', options: statusOptions, onRemove: () => set({ status: 'all' }) },
    { key: 'channel', value: channel, defaultValue: 'all', options: channelOptions, onRemove: () => set({ channels: LIST_CHANNELS }) },
  ])

  return (
    <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
      <FilterBar
        breakpoint="lg"
        labels={{ reset: tl('reset') }}
        compactChipsOnly
        search={{ value: draft ?? filters.q, onChange: onSearch, placeholder: tl('search'), shortcut: 'hint' }}
        controls={[
          <FilterSelect key="clinic" tour="bk-filter-clinic" label={tl('clinicLabel')} value={filters.clinic} onValueChange={(v) => set({ clinic: v })} options={clinicOptions} className="w-full lg:w-[170px]" />,
          <FilterSelect key="range" tour="bk-filter-range" label={tl('range.label')} value={filters.range} onValueChange={(v) => set({ range: v })} options={rangeOptions} className="w-full lg:w-[190px]" />,
          <FilterSelect key="status" tour="bk-filter-status" label={tl('statusLabel')} value={filters.status} onValueChange={(v) => set({ status: v })} options={statusOptions} className="w-full lg:w-[150px]" />,
          <FilterSelect key="channel" tour="bk-filter-channel" label={tl('channelLabel')} value={channel} onValueChange={(v) => set({ channels: v === 'all' ? LIST_CHANNELS : [v] })} options={channelOptions} className="w-full lg:w-[150px]" />,
        ]}
        onReset={reset}
        results={f.bookings(total)}
        chips={chips}
        onClearAll={reset}
      />

      <DataTable
        columns={columns}
        rows={rows}
        rowHref={(r) => `/bookings/${r.id}`}
        rowLabel={(r) => `${nameOf(r.patient, locale)} · ${r.id}`}
        rowActions={rowActions}
        actionsHideBelow="lg"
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

      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="type-body-sm text-muted-foreground">{tl('showing', { shown: String(rows.length), total: f.bookings(total) })}</span>
          <Pager page={page} pageCount={pages} onPageChange={(p) => go({ page: p })} />
        </div>
      )}

      <RescheduleDialog booking={dialog?.kind === 'reschedule' ? dialog.booking : null} serverNow={serverNow} onOpenChange={(o) => !o && setDialog(null)} />
      <CancelOptionsDialog booking={dialog?.kind === 'cancel' ? dialog.booking : null} serverNow={serverNow} onOpenChange={(o) => !o && setDialog(null)} />
      <CancelOptionsDialog booking={dialog?.kind === 'cancelNow' ? dialog.booking : null} mode="cancel-now" serverNow={serverNow} onOpenChange={(o) => !o && setDialog(null)} />
      <WithdrawOfferAlert booking={dialog?.kind === 'withdraw' ? dialog.booking : null} onOpenChange={(o) => !o && setDialog(null)} />
    </div>
  )
}
