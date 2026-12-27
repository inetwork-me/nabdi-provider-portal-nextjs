'use client'

// Notification settings (AR 2025:4511 / EN 2031:19212; 768 2025:5195 / 2031:20079; WAVE6_MAP Pass B, §7.5, Q24, Q25, Q35).
// Head toggle «لي» / «للمنشأة كلها» = DS Tabs Segmented (v1.1 #3; was two sm Buttons with aria-pressed, Q35),
// `?scope=facility` (admin on every branch only; a branch admin sees it disabled with the read-only tip, other roles
// don't see the toggle — Q24 / Q28). Matrix: event × channel switches, one grid mirrored by `dir` (Figma's AR frame is
// not mirrored, map §0.4). Locked cells are on + disabled with the lock note as their tooltip. Each switch saves at once
// (no toast drawn). Quiet hours: switch + From / To Selects in 30-min steps (Q25). Contact card: masked mobile.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { formatTime } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { Blocked } from '@/components/portal/bookings/case/blocked'
import { InfoRow } from '@/components/portal/settings/shared/settings-card'
import { CardHead } from '../contract/section-frame'
import { access } from '@/lib/domain/roles'
import { KINDS } from '@/lib/domain/notifications'
import { usePageContext } from '@/components/portal/pages/page-context'

/**
 * v1.2 (brief §7.10, map D11): the vehicle events sit under Home care. On «لي» a role that can't see a kind's rows
 * (receptionist, doctor, accountant: no vehicle UI) doesn't get its row; the facility matrix keeps every event.
 */
const VEHICLE_EVENT_FLOW = Object.fromEntries(Object.values(KINDS).filter((k) => k.event?.startsWith('vehicle')).map((k) => [k.event, k.flow]))
function groupsFor(groups, scope, role) {
  if (scope === 'facility' || !role) return groups
  return groups
    .map((g) => ({ ...g, events: g.events.filter((e) => !VEHICLE_EVENT_FLOW[e] || access(role, VEHICLE_EVENT_FLOW[e]) !== 'none') }))
    .filter((g) => g.events.length)
}

/**
 * Head toggle (rendered in the Section head's action slot). show: 'none' | 'disabled' | 'full'.
 * v1.1 #3: DS Tabs Segmented with two tabs «لي» / «للمنشأة كلها» (DS example 134:900); the facility tab of a branch admin
 * is aria-disabled but focusable with the tooltip «هذي لمدير النظام بس» (TabsTrigger disabledReason). The C 2025:4511
 * head has no visible label, so «الإشعارات تنطبق على» is the list's aria-label.
 */
export function ScopeToggle({ scope, show }) {
  const t = useTranslations('settings.prefs.scope')
  const ts = useTranslations('settings')
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  if (show === 'none') return null
  const go = (s) => {
    if (s === scope) return
    const sp = new URLSearchParams(search)
    if (s === 'facility') sp.set('scope', 'facility')
    else sp.delete('scope')
    const q = sp.toString()
    router.replace(q ? `${pathname}?${q}` : pathname, { scroll: false })
  }
  return (
    <Tabs value={scope} onValueChange={go} className="gap-0">
      <TabsList data-tour="prefs-scope" aria-label={t('label')}>
        <TabsTrigger value="mine">{t('mine')}</TabsTrigger>
        <TabsTrigger value="facility" disabledReason={show === 'disabled' ? ts('readOnlyTip') : undefined}>
          {t('facility')}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  )
}

/** Local copy of a server value that resets whenever the server sends a new one. */
function useSynced(server) {
  const [state, setState] = React.useState(server)
  const [seen, setSeen] = React.useState(server)
  if (seen !== server) {
    setSeen(server)
    setState(server)
  }
  return [state, setState]
}

const COLS = 'grid grid-cols-[minmax(9rem,1fr)_repeat(4,4.5rem)] items-center md:grid-cols-[minmax(0,1fr)_repeat(4,6rem)]'

function Matrix({ data: raw }) {
  const t = useTranslations('settings.prefs')
  const { role } = usePageContext() ?? {}
  const data = React.useMemo(() => ({ ...raw, groups: groupsFor(raw.groups, raw.scope, role) }), [raw, role])
  const { run } = useModuleAction('settings')
  const [events, setEvents] = useSynced(data.events)
  const isLocked = (e, c) => Boolean(data.locked[e]?.includes(c))
  // Tour 32 anchor (prefs-cell): the first switch the user can change.
  const tourCell = data.groups.flatMap((g) => g.events).flatMap((e) => data.channels.map((c) => `${e}|${c}`)).find((k) => !isLocked(...k.split('|')))
  // Functional updates: two quick switches each change only their own cell (and roll back only their own cell).
  const setCell = (event, channel, on) => setEvents((s) => ({ ...s, [event]: { ...s[event], [channel]: on } }))
  const toggle = async (event, channel, on) => {
    setCell(event, channel, on)
    const res = await run('notification-prefs', { scope: data.scope, event, channel, on }, { refresh: false })
    if (!res) setCell(event, channel, !on)
  }
  return (
    <div className="flex flex-col gap-3">
      <Card data-tour="prefs-matrix" className="gap-0 overflow-x-auto p-0 md:p-0">
        <div role="table" aria-label={t('col.event')} className="min-w-[27rem]">
          <div role="row" className={cn(COLS, 'bg-muted px-4 py-2.5')}>
            <span role="columnheader" className="type-label-sm text-muted-foreground">
              {t('col.event')}
            </span>
            {data.channels.map((c) => (
              <span key={c} role="columnheader" className="text-center type-label-sm text-muted-foreground">
                {t(`col.${c}`)}
              </span>
            ))}
          </div>
          {data.groups.map((g) => (
            <div key={g.key} role="rowgroup">
              <div role="row" className="border-t border-border bg-muted/50 px-4 py-2">
                <span role="rowheader" className="type-label-sm text-foreground">
                  {t(`groups.${g.key}`)}
                </span>
              </div>
              {g.events.map((e) => (
                <div key={e} role="row" className={cn(COLS, 'min-h-11 border-t border-border px-4 py-1.5')}>
                  <span role="rowheader" className="pe-3 type-body-sm text-foreground">
                    {t(`events.${e}`)}
                  </span>
                  {data.channels.map((c) => {
                    const label = t('cellLabel', { event: t(`events.${e}`), channel: t(`col.${c}`) })
                    const locked = isLocked(e, c)
                    return (
                      <span key={c} role="cell" data-tour={tourCell === `${e}|${c}` ? 'prefs-cell' : undefined} className="flex items-center justify-center">
                        {locked ? (
                          <Blocked reason={t('lockedNote')} label={label}>
                            <Switch size="sm" checked disabled tabIndex={-1} aria-hidden="true" />
                          </Blocked>
                        ) : (
                          <Switch size="sm" checked={Boolean(events[e]?.[c])} onCheckedChange={(on) => toggle(e, c, on)} aria-label={label} />
                        )}
                      </span>
                    )
                  })}
                </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
      <p className="type-caption text-muted-foreground">{t('lockedNote')}</p>
    </div>
  )
}

function QuietCard({ data }) {
  const t = useTranslations('settings.prefs.quiet')
  const locale = useLocale()
  const id = React.useId()
  const { run } = useModuleAction('settings')
  const [quiet, setQuiet] = useSynced(data.quiet)
  // Saves are serialized and each one sends the latest full value, so «من» then «إلى» changed quickly both land.
  const latest = React.useRef(quiet)
  const saved = React.useRef(quiet)
  const queue = React.useRef(Promise.resolve())
  React.useEffect(() => {
    latest.current = quiet
  }, [quiet])
  const options = React.useMemo(
    () => data.quietTimes.map((v) => ({ value: v, label: formatTime(`2026-12-13T${v}:00+03:00`, locale) })),
    [data.quietTimes, locale],
  )
  const save = (patch) => {
    const next = { ...latest.current, ...patch }
    latest.current = next
    setQuiet(next)
    queue.current = queue.current.then(async () => {
      const body = latest.current
      if (body.on === saved.current.on && body.from === saved.current.from && body.to === saved.current.to) return
      const res = await run('quiet-hours', { scope: data.scope, ...body }, { refresh: false })
      if (res) saved.current = body
      else {
        latest.current = saved.current
        setQuiet(saved.current)
      }
    })
  }
  return (
    <Card data-tour="prefs-quiet" className="h-full gap-4">
      <CardHead title={t('title')} actions={<Switch data-tour="prefs-quiet-on" size="sm" checked={quiet.on} onCheckedChange={(on) => save({ on })} aria-label={t('title')} />} />
      <p className="type-body-sm text-muted-foreground">{t('desc')}</p>
      <div className="grid grid-cols-2 gap-3">
        {['from', 'to'].map((k) => (
          <div key={k} data-tour={k === 'from' ? 'prefs-quiet-from' : 'prefs-quiet-to'} className="flex min-w-0 flex-col gap-2">
            <label htmlFor={`${id}-${k}`} className="type-label-sm text-foreground">
              {t(k)}
            </label>
            <ResponsiveSelect
              id={`${id}-${k}`}
              title={t(k)}
              aria-label={t(k)}
              value={quiet[k]}
              onValueChange={(v) => save({ [k]: v })}
              options={options}
            />
          </div>
        ))}
      </div>
    </Card>
  )
}

function ContactCard({ contact }) {
  const t = useTranslations('settings.prefs.contact')
  return (
    <Card className="h-full gap-2" data-tour="prefs-contact">
      <CardHead title={t('title')} className="mb-2" />
      <InfoRow label={t('mobile')} value={contact.mobileMasked ? <span dir="ltr">{contact.mobileMasked}</span> : '—'} />
      <InfoRow label={t('whatsapp')} value={t('whatsappSame')} />
      <InfoRow label={t('email')} value={contact.email ? <span dir="ltr">{contact.email}</span> : '—'} />
      <p className="mt-auto pt-2 type-caption text-muted-foreground">{t('note')}</p>
    </Card>
  )
}

export function PrefsView({ data }) {
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Matrix key={data.scope} data={data} />
      <div className="grid gap-4 xl:grid-cols-2">
        <QuietCard key={data.scope} data={data} />
        <ContactCard contact={data.contact} />
      </div>
    </div>
  )
}
