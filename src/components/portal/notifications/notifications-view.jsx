'use client'

// /notifications body (builder C, Wave 6; map §2.3 Notifications All 2026:5575 / Unread 2026:6667 / Empty 2029:10414,
// §6.7, §7.6, D18–D19). The page top = crumbs + All / Unread query tabs (count = this user's unread) + page actions:
//   Outline «إعدادات الإشعارات» (setting-2 → /settings/notifications) · Primary «علّم الكل مقروء» (tick-circle, client
//   action notifications/read { all } → toast allRead with the count). The primary is hidden when nothing is unread
//   (the Empty frame drops it); below 1024 only the round primary shows (PageActions).
// Day groups (Today / Yesterday / Earlier, from the server read): muted label + one Card of rows with separators.
// Row: Icon tile 40 · title (Medium when unread, Regular when read) / meta / «time · source» · unread dot (primary; an
//   empty 8 px slot when read) · action Button sm (booking reply = Primary, the rest Outline). Unread rows are tinted
//   (accent 35%). The title is the row link (stretched over the row): opening the row or its action marks it read.
//   «مو أنا» → Alert Not me (2029:9512) → notifications/not-me → toast session; then «انقفلت» disabled.
//   «أرسلها مرة ثانية» → settings/resend-invite → toast resent (settings.toasts.resent).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { useModuleAction } from '@/hooks/use-module-action'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { TabsRow } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { ModuleEmpty } from '@/components/portal/pages/states'
import { IconTile } from '@/components/portal/icon-tile'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { useNotificationText } from './row-text'

const TILE_TONE = { accent: 'primary', warning: 'warning', success: 'success', destructive: 'destructive' }

/** Mark read, then router.refresh() so the persisted layout (sidebar badge, bell dot) and this list re-read the store. */
function useMarkRead() {
  const router = useRouter()
  return React.useCallback(
    (row) => {
      if (row.read) return
      postAction('/api/actions/notifications/read', { ids: [row.id] })
        .then(() => router.refresh())
        .catch(() => {})
    },
    [router],
  )
}

function NotificationsTop({ data }) {
  const t = useTranslations('notifications')
  const top = useRouteTop()
  const { run, pending } = useModuleAction('notifications')
  // cacheComponents keeps this page mounted (hidden) after leaving it; don't render another route's top with our keys.
  if (!top || top.route.module !== 'notifications') return null
  const { module: mod, crumbs, actions: base, tabLabel } = top
  const markAll = () =>
    run('read', { all: true }, { success: (r) => [t('toasts.allRead.title'), t('toasts.allRead.body', { count: r?.marked ?? data.unread })] })
  const actions = base && {
    secondary: base.secondary,
    primary: data.unread > 0 && base.primary ? { ...base.primary, href: undefined, onClick: markAll, disabled: pending, loading: pending } : undefined,
  }
  // Figma 2026:6667 draws the unread count as text in the label («غير المقروءة · 5»), not a count badge.
  const tabs = mod.tabs.map((x) => ({ value: x.value, label: x.count && data.unread > 0 ? `${t(x.label)} · ${data.unread}` : t(x.label), href: x.href }))
  return (
    <>
      <PageCrumbs items={crumbs} />
      <TabsRow tabs={tabs} value={data.tab} label={tabLabel} actions={actions} />
    </>
  )
}

function RowAction({ row, label, onNotMe, onResend, busy, markRead }) {
  const a = row.action
  if (!a || !label) return null
  const variant = row.kind === 'booking-request' ? 'default' : 'outline'
  const cls = 'relative z-10 min-w-11'
  if (a.disabled) {
    return (
      <Button size="sm" variant="outline" disabled className={cls}>
        {label}
      </Button>
    )
  }
  if (a.href) {
    return (
      <Button size="sm" variant={variant} asChild className={cls}>
        <Link href={a.href} onClick={() => markRead(row)}>
          {label}
        </Link>
      </Button>
    )
  }
  const onClick = a.run === 'notifications/not-me' ? () => onNotMe(row) : a.run === 'settings/resend-invite' ? () => onResend(row) : undefined
  return (
    <Button size="sm" variant={variant} className={cls} onClick={onClick} disabled={busy} loading={busy}>
      {label}
    </Button>
  )
}

function NotificationRow({ row, fmt, onNotMe, onResend, busy, markRead }) {
  const { title, meta } = fmt.text(row)
  const label = fmt.actionLabel(row)
  const titleCls = cn('text-foreground', row.read ? 'type-body' : 'type-label')
  return (
    <div data-slot="notification-row" data-unread={row.read ? undefined : true} className={cn('relative flex items-center gap-3 px-4 py-3.5 md:px-5', !row.read && 'bg-accent/35')}>
      <IconTile icon={row.icon} tone={TILE_TONE[row.tone] ?? 'primary'} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        {row.href ? (
          <Link
            href={row.href}
            onClick={() => markRead(row)}
            className={cn(titleCls, 'outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset')}
          >
            {title}
          </Link>
        ) : (
          <span className={titleCls}>{title}</span>
        )}
        {meta && <span className="type-body-sm text-muted-foreground">{meta}</span>}
        <span className="type-caption text-muted-foreground">{fmt.timeLine(row)}</span>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', row.read ? 'bg-transparent' : 'bg-primary')} />
        <RowAction row={row} label={label} onNotMe={onNotMe} onResend={onResend} busy={busy} markRead={markRead} />
      </div>
    </div>
  )
}

function NotMeAlert({ row, open, onOpenChange }) {
  const t = useTranslations('notifications')
  const { run, pending } = useModuleAction('notifications')
  const confirm = async (e) => {
    e.preventDefault()
    if (!row) return
    const res = await run('not-me', { id: row.id }, { success: [t('toasts.session.title'), t('toasts.session.body')] })
    if (res) onOpenChange(false)
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <AlertDialogContent size="md" tone="destructive">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('notMe.title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('notMe.body')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('notMe.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} disabled={pending}>
            {t('notMe.confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

export function NotificationsView({ data }) {
  const t = useTranslations('notifications')
  const tr = useTranslations('settings.toasts.resent')
  const fmt = useNotificationText(data.now)
  const markRead = useMarkRead()
  const settings = useModuleAction('settings')
  const [notMe, setNotMe] = React.useState({ row: null, open: false })
  const [resending, setResending] = React.useState(null)

  const resend = async (row) => {
    setResending(row.id)
    markRead(row)
    await settings.run('resend-invite', { id: row.data?.userId }, { success: [tr('title'), tr('body', { name: fmt.name(row.data?.user) })], tone: 'info' })
    setResending(null)
  }

  return (
    <>
      <NotificationsTop data={data} />
      {data.empty ? (
        <ModuleEmpty moduleKey="notifications" className="max-w-[400px]" />
      ) : (
        <div className="flex flex-col gap-6">
          {data.groups.map((g) => (
            <section key={g.key} aria-labelledby={`nt-${g.key}`} className="flex flex-col gap-3">
              <h2 id={`nt-${g.key}`} className="type-label-sm text-muted-foreground">
                {g.key === 'earlier' ? t('day.earlier') : t(`day.${g.key}`, { date: fmt.dayDate(g.date) })}
              </h2>
              <Card className="gap-0 overflow-hidden p-0 md:p-0">
                {g.rows.map((row, i) => (
                  <React.Fragment key={row.id}>
                    {i > 0 && <Separator />}
                    <NotificationRow row={row} fmt={fmt} busy={resending === row.id} markRead={markRead} onNotMe={(r) => setNotMe({ row: r, open: true })} onResend={resend} />
                  </React.Fragment>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
      <NotMeAlert row={notMe.row} open={notMe.open} onOpenChange={(o) => setNotMe((s) => ({ ...s, open: o }))} />
    </>
  )
}
