'use client'

// Users & permissions (AR 2023:2083 / 768 2023:2978 · EN 2031:13031 / 2031:14031; map Pass A "Users", §7.3, Q7, Q9,
// Q28, Q33, Q44). Section head + Outline sm «الصلاحيات» (shield-tick → /settings/users/permissions) + Primary sm «ادعُ
// مستخدم» (user-add → Invite sheet) · 4 Stat cards (Users · Roles · Pending invites · Two-step; 2×2 at 768) · table:
// User (avatar initials + name + email LTR) · Role 150 (Badge soft: admin Primary, else Secondary) · Branches 150 (drops
// at 768) · Status 120 (Active success · Invite pending warning · Invite expired secondary · Paused destructive) · ⋯
// (Menu User 2029:9030: «عدّل الدور والفروع» · «أرسل الدعوة مرة ثانية» (invited / expired only) · «أوقف الدخول»
// destructive → Alert, or «رجّع الدخول» on paused rows, Q9). Foot: «8 من 24 مستخدم» / «9–16 من 24 مستخدم» + the DS
// pager (8 per page → 3 pages, Q7; ?page=). Rows are not clickable (as drawn).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataTable } from '@/components/nabdi/data-table'
import { Pager } from '@/components/nabdi/pager'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { StatCard } from '@/components/nabdi/stat-card'
import { branchShort } from '@/components/portal/services/shared/format'
import { SettingsHead } from '../facility/section-head'
import { InviteSheet, PauseUserAlert, useRoleLabel, useUserActions } from './user-overlays'

const STATUS = {
  active: { key: 'active', tone: 'success' },
  invited: { key: 'invitePending', tone: 'warning' },
  expired: { key: 'inviteExpired', tone: 'secondary' },
  paused: { key: 'paused', tone: 'destructive' },
}

function RowMenu({ row, onEdit, onPause, actions, tour }) {
  const t = useTranslations('settings')
  const tm = useTranslations('settings.menus.user')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const name = pick(row.name, locale)
  const reason = (ok) => (ok ? null : row.self ? te('self') : t('readOnlyTip'))
  const withReason = (label, r) =>
    r ? (
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="type-caption text-muted-foreground">{r}</span>
      </span>
    ) : (
      label
    )
  const editR = reason(row.can.edit)
  const items = [{ key: 'edit', label: withReason(tm('editRoleBranches'), editR), icon: 'edit-2', disabled: Boolean(editR), tour: tour === 'staff-invited-menu' ? 'staff-edit' : undefined, onSelect: onEdit }]
  if (row.status === 'invited' || row.status === 'expired') {
    const r = reason(row.can.resend)
    items.push({ key: 'resend', label: withReason(tm('resendInvite'), r), icon: 'send-2', disabled: Boolean(r), tour: tour === 'staff-invited-menu' ? 'staff-resend' : undefined, onSelect: () => actions.resend(row) })
  }
  if (row.status === 'paused') {
    const r = reason(row.can.resume)
    items.push({ key: 'restore', label: withReason(tm('restoreAccess'), r), icon: 'unlock', disabled: Boolean(r), tour: tour === 'staff-paused-menu' ? 'staff-restore' : undefined, onSelect: () => actions.restore(row) })
  } else if (row.status === 'active') {
    // Not self, not the last all-branch admin (409 lastAdmin), else the reason.
    const r = row.can.pause ? null : row.self ? te('self') : row.can.edit ? te('lastAdmin') : t('readOnlyTip')
    items.push({ key: 'pause', label: withReason(tm('pauseAccess'), r), icon: 'lock', variant: 'destructive', disabled: Boolean(r), tour: tour === 'staff-active-menu' ? 'staff-pause' : undefined, onSelect: onPause })
  }
  return (
    <ResponsiveMenu
      title={t('users.rowMenu', { name })}
      trigger={
        <Button variant="outline" size="icon-sm" aria-label={t('users.rowMenu', { name })} data-tour={tour} className="relative z-10">
          <Icon name="more" size={16} />
        </Button>
      }
      items={items}
    />
  )
}

/** data: usersPage(s, { page }). */
export function UsersView({ data }) {
  const t = useTranslations('settings.users')
  const locale = useLocale()
  const roleLabel = useRoleLabel()
  const actions = useUserActions()
  const [overlay, setOverlay] = React.useState(null)
  const { stats, rows, rights } = data
  const row = overlay?.id ? rows.find((r) => r.id === overlay.id) : null
  // V1.4 tour anchors: the first invited user (edit / resend), the last user who can be paused, the first paused one.
  const tourRow = {
    invited: rows.find((r) => (r.status === 'invited' || r.status === 'expired') && r.can.edit)?.id,
    active: rows.findLast((r) => r.status === 'active' && r.can.pause)?.id,
    paused: rows.find((r) => r.status === 'paused' && r.can.resume)?.id,
  }
  const tourOf = (r) => (r.id === tourRow.invited ? 'staff-invited-menu' : r.id === tourRow.active ? 'staff-active-menu' : r.id === tourRow.paused ? 'staff-paused-menu' : undefined)
  const branchesOf = (ids) =>
    ids === 'all'
      ? t('branchesAll')
      : (ids ?? [])
          .map((id) => data.branches.find((b) => b.id === id))
          .filter(Boolean)
          .map((b) => branchShort(b, locale))
          .join(' · ')

  const columns = [
    {
      key: 'user',
      header: t('col.user'),
      mobile: 'title',
      cell: (r) => (
        <div className="flex min-w-0 items-center gap-3">
          <Avatar initials={pick(r.initials, locale)} />
          <div className="flex min-w-0 flex-col">
            <span className="truncate type-label text-foreground">{pick(r.name, locale)}</span>
            <span dir="ltr" className="truncate text-start type-caption text-muted-foreground">
              {r.email}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('col.role'),
      width: 150,
      mobile: 'meta',
      cell: (r) => (
        <Badge variant={r.role === 'admin' ? 'primary' : 'secondary'} tone="soft">
          {roleLabel(r)}
        </Badge>
      ),
    },
    { key: 'branches', header: t('col.branches'), width: 150, hideBelow: 'lg', cell: (r) => <span className="type-body-sm text-foreground">{branchesOf(r.branchIds)}</span> },
    {
      key: 'status',
      header: t('col.status'),
      width: 120,
      mobile: 'status',
      cell: (r) => (
        <Badge variant={STATUS[r.status]?.tone ?? 'secondary'} tone="soft">
          {t(`status.${STATUS[r.status]?.key ?? 'active'}`)}
        </Badge>
      ),
    },
  ]

  const caption = data.page === 1 ? t('foot.count', { count: data.to, total: data.total }) : t('foot.range', { from: data.from, to: data.to, total: data.total })

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead
        section="users"
        actions={{
          secondary: { href: '/settings/users/permissions', icon: 'shield-tick' },
          primary: { icon: 'user-add', onClick: () => setOverlay({ kind: 'invite' }), readOnly: !rights.users },
        }}
      />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard label={t('stats.users.label')} icon="profile-2-user" value={stats.users} caption={t('stats.users.sub', { count: stats.branches })} />
        <StatCard label={t('stats.roles.label')} icon="shield-tick" value={stats.roles} caption={t('stats.roles.sub')} />
        <StatCard
          label={t('stats.pending.label')}
          icon="timer-1"
          value={stats.pending.count}
          caption={stats.pending.count ? t('stats.pending.sub', { days: stats.pending.daysLeft ?? 0 }) : t('stats.pending.none')}
        />
        <StatCard label={t('stats.twoStep.label')} icon="lock" value={t('stats.twoStep.value')} caption={t('stats.twoStep.sub')} />
      </div>
      {/* Wave 7 tour anchor (tour 29): DataTable takes no extra props, so a plain wrapper carries it. */}
      <div data-tour="users-table" className="min-w-0">
        <DataTable
          columns={columns}
          rows={rows}
          rowActions={(r) => <RowMenu row={r} tour={tourOf(r)} actions={actions} onEdit={() => setOverlay({ kind: 'edit', id: r.id })} onPause={() => setOverlay({ kind: 'pause', id: r.id })} />}
          cellClassName="h-[69px]"
          caption={t('caption')}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="type-caption text-muted-foreground">{caption}</span>
        {data.pages > 1 && (
          <Pager variant="default" page={data.page} pageCount={data.pages} getHref={(p) => (p === 1 ? '/settings/users' : `/settings/users?page=${p}`)} linkAs={Link} className="w-auto" />
        )}
      </div>

      <InviteSheet
        open={overlay?.kind === 'invite' || overlay?.kind === 'edit'}
        onOpenChange={(o) => !o && setOverlay(null)}
        row={overlay?.kind === 'edit' ? row : null}
        roles={data.roles.map((r) => r.key)}
        branches={data.branches}
        assignable={data.assignable}
        orgAdmin={rights.orgAdmin}
      />
      <PauseUserAlert user={overlay?.kind === 'pause' ? row : null} open={overlay?.kind === 'pause'} onOpenChange={(o) => !o && setOverlay(null)} />
    </div>
  )
}
