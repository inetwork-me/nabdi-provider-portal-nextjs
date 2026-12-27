'use client'

// Branches (AR 2020:1004 / 768 2020:1532 · EN 2031:10398 / 2031:11104; map Pass A "Branches", §7.1, §7.8, Q2, Q3, Q10).
// Section head «الفروع» + «3 فروع · …» + Primary sm «أضف فرع» (org admin, D11) · table card: Branch (name + «الرئيسي» +
// address) · Phone 120 · Clinics 72 · Modules 170 (computed label, D2) · Status 200 (Badge soft) · ⋯ (Menu Branch
// 2029:9179: «عدّل الفرع» · «ساعات العمل» → /schedule?branch= · «وقّف الحجوزات مؤقتًا» → the shell Pause dialog for
// that branch, «رجّع الاستقبال» when it is paused). 768: Phone and Modules drop. The whole row opens the Branch sheet
// (edit mode; read-only for a branch the user can't edit). Info note at the end.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { notify } from '@/components/nabdi/notify'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/nabdi/data-table'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { PauseDialog, PAUSE_UNTIL } from '@/components/portal/pause-dialog'
import { hijriShort } from '@/components/portal/services/shared/format'
import { SettingsHead } from '../facility/section-head'
import { BranchSheet } from './branch-sheet'

const UNTIL = { [PAUSE_UNTIL.manual]: 'resume', [PAUSE_UNTIL.hour]: 'hour', [PAUSE_UNTIL.endOfDay]: 'day' }
const STATUS_TONE = { accepting: 'success', paused: 'warning', 'pending-licence': 'info' }

function pauseTimes(now) {
  if (!now) return {}
  const hourAt = new Date(Date.parse(now) + 3600_000).toISOString()
  const d = new Date(Date.parse(now) + 86400_000).toISOString().slice(0, 10)
  return { hourAt, tomorrowAt: `${d}T08:00:00+03:00` }
}

export function BranchStatusBadge({ status }) {
  const t = useTranslations('settings.branches.status')
  const locale = useLocale()
  const label =
    status.kind === 'paused'
      ? status.until
        ? t('paused', { date: hijriShort(status.until, locale) })
        : t('pausedOpen')
      : status.kind === 'pending-licence'
        ? t('pendingLicence')
        : t('accepting')
  return (
    <Badge variant={STATUS_TONE[status.kind] ?? 'secondary'} tone="soft" className="whitespace-normal text-start">
      {label}
    </Badge>
  )
}

/** Pause / resume one branch's Nabdi bookings with the shell action, which works on the working branch: switch to the
 * row's branch, post, switch back (the user's working branch never changes). */
function useBranchBookings(current) {
  const tc = useTranslations('common.errors')
  const ts = useTranslations('shell.toast')
  const router = useRouter()
  const [pending, setPending] = React.useState(false)
  const go = async (branchId, body, ok) => {
    setPending(true)
    try {
      if (branchId !== current) await postAction('/api/actions/shell/branch', { branchId })
      try {
        await postAction('/api/actions/shell/bookings-status', body)
        ok()
      } finally {
        if (branchId !== current) await postAction('/api/actions/shell/branch', { branchId: current })
      }
    } catch (e) {
      notify.error(tc.has(e.code) ? tc(e.code) : tc('server'))
    } finally {
      setPending(false)
      router.refresh()
    }
  }
  return {
    pending,
    pause: (branchId, until) => go(branchId, { status: 'paused', until: UNTIL[until] ?? 'resume' }, () => notify.warning(ts('paused'), { description: ts('pausedDesc') })),
    resume: (branchId) => go(branchId, { status: 'accepting' }, () => notify.success(ts('resumed'), { description: ts('resumedDesc') })),
  }
}

function RowMenu({ row, canPause, onEdit, onPause, onResume, tour }) {
  const t = useTranslations('settings')
  const tm = useTranslations('settings.menus.branch')
  const tsh = useTranslations('shell.paused')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  const router = useRouter()
  const name = pick(row.name, locale)
  const pauseReason = !canPause ? tc('forbidden') : !row.canEdit ? t('readOnlyTip') : null
  const withReason = (label, reason) =>
    reason ? (
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="type-caption text-muted-foreground">{reason}</span>
      </span>
    ) : (
      label
    )
  const paused = row.status.kind === 'paused'
  return (
    // The menu renders in a portal, but React events still bubble to the clickable row.
    <span className="contents" onClick={(e) => e.stopPropagation()}>
      <ResponsiveMenu
        title={t('branches.rowMenu', { branch: name })}
        trigger={
          <Button variant="outline" size="icon-sm" aria-label={t('branches.rowMenu', { branch: name })} data-tour={tour} className="relative z-10">
            <Icon name="more" size={16} />
          </Button>
        }
        items={[
          { key: 'edit', label: tm('edit'), icon: 'edit-2', tour: tour && 'branch-menu-edit', onSelect: onEdit },
          { key: 'hours', label: tm('hours'), icon: 'clock', tour: tour && 'branch-menu-hours', onSelect: () => router.push(`/schedule?branch=${row.id}`) },
          paused
            ? { key: 'resume', label: withReason(tsh('resume'), pauseReason), icon: 'refresh', disabled: Boolean(pauseReason), tour: tour && 'branch-menu-resume', onSelect: onResume }
            : { key: 'pause', label: withReason(tm('pauseBookings'), pauseReason), icon: 'timer-1', disabled: Boolean(pauseReason), tour: tour && 'branch-menu-pause', onSelect: onPause },
        ]}
      />
    </span>
  )
}

/** data: branchesPage(s) + { current (working branch id | 'all'), canPause, now }. */
export function BranchesView({ data }) {
  const t = useTranslations('settings.branches')
  const locale = useLocale()
  const { rows, cities, rights, current, canPause, now } = data
  const [overlay, setOverlay] = React.useState(null)
  const bookings = useBranchBookings(current)
  const times = React.useMemo(() => pauseTimes(now), [now])
  const close = (o) => !o && setOverlay(null)
  const row = overlay?.id ? rows.find((r) => r.id === overlay.id) : null
  const main = rows.find((r) => r.main) ?? rows[0]

  const columns = [
    {
      key: 'branch',
      header: t('col.branch'),
      mobile: 'title',
      cell: (r) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="flex flex-wrap items-center gap-2">
            <span className="type-label text-foreground">{pick(r.name, locale)}</span>
            {r.main && (
              <Badge variant="primary" tone="soft">
                {t('main')}
              </Badge>
            )}
          </span>
          <span className="type-caption text-muted-foreground">{pick(r.address, locale)}</span>
        </div>
      ),
    },
    {
      key: 'phone',
      header: t('col.phone'),
      width: 120,
      hideBelow: 'lg',
      mobile: 'meta',
      cell: (r) => (
        <span dir="ltr" className="type-body-sm tabular-nums text-foreground">
          {r.phone}
        </span>
      ),
    },
    { key: 'clinics', header: t('col.clinics'), width: 72, cell: (r) => <span className="type-body-sm tabular-nums text-foreground">{r.clinics}</span> },
    {
      key: 'modules',
      header: t('col.modules'),
      width: 170,
      hideBelow: 'lg',
      mobile: 'meta',
      cell: (r) => <span className="type-body-sm text-foreground">{t(`modules.${r.modulesLabel}`)}</span>,
    },
    { key: 'status', header: t('col.status'), width: 200, mobile: 'status', cell: (r) => <BranchStatusBadge status={r.status} /> },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead
        section="branches"
        description={t('desc', { count: rows.length })}
        actions={{ primary: { icon: 'add', onClick: () => setOverlay({ kind: 'add' }), readOnly: !rights.facility } }}
      />
      <DataTable
        columns={columns}
        rows={rows}
        onRowClick={(r) => setOverlay({ kind: 'edit', id: r.id })}
        rowLabel={(r) => pick(r.name, locale)}
        rowActions={(r) => (
          <RowMenu
            row={r}
            tour={r.id === rows[0]?.id ? 'branch-menu' : undefined}
            canPause={canPause}
            onEdit={() => setOverlay({ kind: 'edit', id: r.id })}
            onPause={() => setOverlay({ kind: 'pause', id: r.id })}
            onResume={() => bookings.resume(r.id)}
          />
        )}
        cellClassName="h-[73px]"
        caption={t('caption')}
      />
      <Alert variant="info">
        <AlertTitle className="whitespace-normal">{t('note')}</AlertTitle>
      </Alert>

      <BranchSheet
        open={overlay?.kind === 'add' || overlay?.kind === 'edit'}
        onOpenChange={close}
        row={overlay?.kind === 'edit' ? row : null}
        readOnly={overlay?.kind === 'edit' ? !row?.canEdit : !rights.facility}
        cities={cities}
        mainName={main?.short ?? main?.name}
      />
      <PauseDialog
        open={overlay?.kind === 'pause'}
        onOpenChange={close}
        {...times}
        onConfirm={(until) => {
          const id = overlay?.id
          setOverlay(null)
          if (id) bookings.pause(id, until)
        }}
      />
    </div>
  )
}
