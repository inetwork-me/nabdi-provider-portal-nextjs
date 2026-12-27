'use client'

// Practitioners tab (AR 1440 2026:3712 / 768 2026:4308 · EN 2037:10965 / 2037:11771; map §2.2 Practitioners, §7.9).
// Top: tabs + «أضف ممارس» (user-add; 768 round icon). Filters: search (flex-1) + role Select 200 («كل التخصصات» /
// "All roles"); URL state ?q=&profession= (server filters: practitionersFor). Table card: Practitioner (avatar + name +
// role; 768: «role · branch») · Branch 130 · Visits today 170 (load caption + bar, amber ≥ 75 %) · Rating 90 (amber star,
// hidden at 768 as drawn) · Status 180 · ⋯ (Open profile · Edit details · View schedule · Pause / Resume visits).
// The whole row opens the Practitioner sheet. Deep link: ?open=<id> opens the sheet on load.
// v1.2 (brief §7.8, roles with vehicles only): column «مركبة اليوم» 120 after Branch (code or «—»); 768 meta line
// «role · branch · HC-0x». Drivers (Q3, type 'driver') read «سائق» with no visits and no load bar.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { DataTable } from '@/components/nabdi/data-table'
import { FilterBar, filterChips } from '@/components/nabdi/filter-bar'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop, useVisibleTabs } from '@/components/portal/pages/route-top'
import { usePageContext } from '@/components/portal/pages/page-context'
import { access } from '@/lib/domain/roles'
import { branchShort } from '@/components/portal/services/shared/format'
import { HomeCareClosingAlert } from '@/components/portal/home-care/shared/closing-alert'
import { LoadBar, PracStatusBadge, PractitionerCell, Rating } from '@/components/portal/home-care/shared'
import { PausePractitionerAlert, PractitionerFormSheet, PractitionerSheet, useCanViewSchedule, useResumePractitioner } from './overlays'

const sexOf = (x) => x?.sex ?? 'm'

/** The tab top: crumbs + tabs + «أضف ممارس» wired to the Add sheet (role-gated by the route spec). */
export function PractitionersTop({ onAdd }) {
  const t = useTranslations('homeCare')
  const top = useRouteTop()
  const { counts } = usePageContext()
  const tabs = useVisibleTabs(top?.module ?? { tabs: [] })
  if (!top) return null
  const { route, crumbs, actions: base, tabLabel } = top
  const primary = base?.primary && {
    ...base.primary,
    href: undefined,
    onClick: onAdd ?? base.primary.onClick,
  }
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow
        tabs={tabs.map((x) => ({
          value: x.value,
          label: t(x.label),
          href: x.href,
          count: x.count && counts?.[x.count] > 0 ? counts[x.count] : undefined,
        }))}
        value={route.tab}
        label={tabLabel}
        actions={primary ? { primary } : null}
      />
      <HomeCareClosingAlert />
    </>
  )
}

function RowMenu({ row, onOpen, onEdit, onPause, onResume, tour = false }) {
  const t = useTranslations('homeCare.practitioners')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  const router = useRouter()
  const canSchedule = useCanViewSchedule()
  const name = pick(row.name, locale)
  const scheduleReason = !row.userId ? t('scheduleAppOnly') : !canSchedule ? tc('forbidden') : null
  const withReason = (label, reason) =>
    reason ? (
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="type-caption text-muted-foreground">{reason}</span>
      </span>
    ) : (
      label
    )
  // The menu renders in a portal, but React events still bubble to the clickable row: stop them here so a menu
  // item never also opens the profile sheet.
  return (
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <ResponsiveMenu
        title={t('rowMenu', { name })}
        trigger={
          <Button variant="outline" size="icon-sm" aria-label={t('rowMenu', { name })} className="relative z-10" data-tour={tour ? 'prac-row-menu' : undefined}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={[
          { key: 'open', tour: 'prac-open-item', label: t('menu.open'), icon: 'eye', onSelect: onOpen },
          {
            key: 'edit',
            tour: 'prac-edit-item',
            label: t('menu.edit'),
            icon: 'edit-2',
            onSelect: onEdit,
          },
          {
            key: 'schedule',
            tour: 'prac-schedule-item',
            label: withReason(t('menu.schedule'), scheduleReason),
            icon: 'calendar-1',
            disabled: Boolean(scheduleReason),
            onSelect: () => router.push(`/schedule/staff/${row.userId}`),
          },
          row.paused
            ? {
                key: 'resume',
                tour: 'prac-resume-item',
                label: t('menu.resume'),
                icon: 'refresh',
                onSelect: onResume,
              }
            : {
                key: 'pause',
                tour: 'prac-pause-item',
                label: t('menu.pause'),
                icon: 'minus-cirlce',
                onSelect: onPause,
              },
        ]}
      />
    </span>
  )
}

function RoleSelect({ value, onValueChange, options, label, className, tour }) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger aria-label={label} className={className} data-tour={tour}>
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

/** data: practitionersFor(); options: formOptions (districts, branches…); branchNames: { id: { ar, en } }. */
export function PractitionersView({ data, options, branchNames, defaultBranch }) {
  const t = useTranslations('homeCare')
  const tp = useTranslations('homeCare.practitioners')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const [pending, startTransition] = React.useTransition()
  const [draft, setDraft] = React.useState(null)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const [overlay, setOverlay] = React.useState(() => {
    const open = search.get('open')
    return open && data.rows.some((r) => r.id === open) ? { kind: 'sheet', id: open } : null
  })
  const { resume } = useResumePractitioner()

  const go = (next, { replace = false } = {}) => {
    const sp = new URLSearchParams()
    const q = next.q ?? data.q
    const profession = next.profession ?? data.profession
    if (q) sp.set('q', q)
    if (profession && profession !== 'all') sp.set('profession', profession)
    const qs = sp.toString()
    const href = qs ? `${pathname}?${qs}` : pathname
    startTransition(() => (replace ? router.replace(href, { scroll: false }) : router.push(href, { scroll: false })))
  }
  const onSearch = (e) => {
    const v = e.target.value
    setDraft(v)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go({ q: v }, { replace: true }), 300)
  }
  const reset = () => {
    clearTimeout(timer.current)
    setDraft(null)
    go({ q: '', profession: 'all' })
  }
  // The role dropdown's options, shared by the Select and its chip.
  const roleOptions = data.professions.map((p) => ({ value: p, label: p === 'all' ? tp('roleAll') : t(`profession.${p}`, { sex: 'm' }) }))

  // S4 / D2: the label branch (Turki, Hind «النسيم») is shown; scope still uses branchId.
  const branchOf = (r) => {
    const id = r.branchLabelId ?? r.homeBranchId ?? r.branchId
    return branchShort(branchNames[id], locale) || id
  }
  const role = (r) => (r.type === 'driver' ? t('vehicle.driver') : t(`profession.${r.profession}`, { sex: sexOf(r) }))
  const { role: sessionRole } = usePageContext()
  const vehicles = sessionRole === undefined || access(sessionRole, 'vehicle-kit-check') === 'full'
  const ltrCode = (c) => `\u2066${c}\u2069`
  // A practitioner on leave rides no vehicle today (Figma 2026:3712: Hind «—»), even when she is a vehicle's default crew.
  const vehicleOf = (r) => (r.live?.key === 'on-leave' || r.paused ? null : r.vehicle?.code ?? null)
  // ?open=<id> (Dispatch rows of builder A): opened on load above (only ids in this role's scoped rows); closing clears it.
  const close = (o) => {
    if (o) return
    setOverlay(null)
    if (search.get('open')) go({}, { replace: true })
  }
  const current = overlay?.id ? data.rows.find((r) => r.id === overlay.id) : null

  // Wave 7 tour anchors (tour 21): the first row, and the licence badge (the first row with a licence state, else the
  // first row's status). Both table layouts carry them; the tour takes the visible one.
  const firstId = data.rows[0]?.id
  const licenceId = (data.rows.find((r) => String(r.live?.key ?? '').startsWith('licence-')) ?? data.rows[0])?.id
  const columns = [
    {
      key: 'practitioner',
      header: tp('cols.practitioner'),
      mobile: 'title',
      cell: (r) => (
        <div data-tour={r.id === firstId ? 'practitioner-row' : undefined} className="min-w-0">
          <PractitionerCell
            practitioner={r}
            sub={
              <>
                {role(r)}
                <span className="lg:hidden">
                  {' · '}
                  {branchOf(r)}
                  {vehicles && vehicleOf(r) ? ` · ${ltrCode(vehicleOf(r))}` : null}
                </span>
              </>
            }
          />
        </div>
      ),
    },
    {
      key: 'branch',
      header: tp('cols.branch'),
      width: 130,
      hideBelow: 'lg',
      cell: (r) => <span className="type-body-sm text-foreground">{branchOf(r)}</span>,
    },
    vehicles && {
      key: 'vehicle',
      header: tp('cols.vehicle'),
      width: 120,
      hideBelow: 'lg',
      cell: (r) => <span className="type-body-sm text-foreground">{vehicleOf(r) ? ltrCode(vehicleOf(r)) : '—'}</span>,
    },
    {
      key: 'load',
      header: tp('cols.load'),
      width: 170,
      mobile: 'meta',
      cell: (r) =>
        r.type === 'driver' ? (
          <span className="type-caption text-muted-foreground">—</span>
        ) : r.load.count === 0 ? (
          <span className="type-caption text-muted-foreground">{t('load.none', { sex: sexOf(r) })}</span>
        ) : (
          <LoadBar
            done={r.load.count}
            capacity={r.load.limit}
            label={t('load.count', {
              count: r.load.count,
              limit: r.load.limit,
            })}
            className="w-full max-w-[170px]"
          />
        ),
    },
    {
      key: 'rating',
      header: tp('cols.rating'),
      width: 90,
      hideBelow: 'lg',
      cell: (r) =>
        r.rating ? (
          <Rating value={r.rating.value} className="type-label-sm text-foreground" />
        ) : (
          <span className="type-caption text-muted-foreground">{tp('noRating')}</span>
        ),
    },
    {
      key: 'status',
      header: tp('cols.status'),
      width: 180,
      mobile: 'status',
      cell: (r) =>
        r.id === licenceId ? (
          <span data-tour="practitioner-licence" className="inline-flex">
            <PracStatusBadge status={r.live?.key} sex={sexOf(r)} leaveUntil={r.leave?.to} />
          </span>
        ) : (
          <PracStatusBadge status={r.live?.key} sex={sexOf(r)} leaveUntil={r.leave?.to} />
        ),
    },
  ].filter(Boolean)
  const filtered = Boolean(data.q) || data.profession !== 'all'

  return (
    <>
      <PractitionersTop onAdd={() => setOverlay({ kind: 'add' })} />
      <div className={cn('flex min-w-0 flex-col gap-6 transition-opacity', pending && 'opacity-60')} aria-busy={pending || undefined}>
        <FilterBar
          search={{
            value: draft ?? data.q,
            onChange: onSearch,
            placeholder: tp('search'),
          }}
          controls={[
            <RoleSelect
              key="role"
              tour="prac-role-filter"
              label={tp('roleLabel')}
              value={data.profession}
              onValueChange={(v) => go({ profession: v })}
              options={roleOptions}
              className="w-full md:w-[150px] lg:w-[200px]"
            />,
          ]}
          onReset={reset}
          chips={filterChips([{ key: 'role', value: data.profession, defaultValue: 'all', options: roleOptions, onRemove: () => go({ profession: 'all' }) }])}
          onClearAll={reset}
        />
        <DataTable
          columns={columns}
          rows={data.rows}
          onRowClick={(r) => setOverlay({ kind: 'sheet', id: r.id })}
          rowLabel={(r) => pick(r.name, locale)}
          rowActions={(r) => (
            <RowMenu
              row={r}
              tour={r.id === firstId}
              onOpen={() => setOverlay({ kind: 'sheet', id: r.id })}
              onEdit={() => setOverlay({ kind: 'edit', id: r.id })}
              onPause={() => setOverlay({ kind: 'pause', id: r.id })}
              onResume={() => resume(r)}
            />
          )}
          actionsHeader={tp('cols.actions')}
          headerHideBelow="lg"
          cellClassName="h-[73px] max-lg:h-16"
          caption={tp('caption')}
          empty={
            <Card className="items-center justify-center border-0 px-6 py-16 shadow-none">
              {filtered ? (
                <Empty
                  icon="search-normal-1"
                  title={tp('noResults.title')}
                  description={tp('noResults.body')}
                  action={
                    <Button variant="outline" onClick={reset}>
                      <Icon name="refresh" size={16} />
                      {tp('noResults.action')}
                    </Button>
                  }
                />
              ) : (
                <Empty icon="profile-2-user" title={tp('empty.title')} description={tp('empty.body')} className="max-w-[420px]" />
              )}
            </Card>
          }
        />
      </div>
      <PractitionerSheet id={overlay?.kind === 'sheet' ? overlay.id : current?.id} open={overlay?.kind === 'sheet'} onOpenChange={close} branchNames={branchNames} />
      <PractitionerFormSheet
        mode="add"
        open={overlay?.kind === 'add'}
        onOpenChange={close}
        options={options}
        defaultBranch={defaultBranch}
      />
      <PractitionerFormSheet
        mode="edit"
        open={overlay?.kind === 'edit'}
        onOpenChange={close}
        id={overlay?.kind === 'edit' ? overlay.id : undefined}
      />
      <PausePractitionerAlert
        practitioner={overlay?.kind === 'pause' ? current : null}
        open={overlay?.kind === 'pause'}
        onOpenChange={close}
      />
    </>
  )
}
