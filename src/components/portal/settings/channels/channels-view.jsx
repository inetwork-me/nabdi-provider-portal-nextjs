'use client'

// Booking channels (AR 2025:5723 / EN 2031:20786; 768 2025:6212 / 2031:21518; WAVE6_MAP Pass B, §7.10, Q26, Q27, Q46).
// 3 equal channel cards (Book through Nabdi · Online · Walk-in): 30-day share (stored Nabdi analytics), facts, the
// Online embed link + «انسخ» (toast «انتسخ الرابط», Q26), and the card switch = every branch (org admin; on when any
// branch has it on). Channels-by-branch table mirrored by `dir` (Figma's AR table is not mirrored): each cell writes
// that branch; a branch keeps at least one channel on (the last one is disabled with the reason). Sharaie's caption
// comes from its Nabdi pause (bookingsStatus), not from channelsOff. Saves at once; no toast drawn for the switches.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { notify } from '@/components/nabdi/notify'
import { Blocked } from '@/components/portal/bookings/case/blocked'
import { InfoRow } from '@/components/portal/settings/shared/settings-card'
import { dayMonth } from '@/components/portal/finance/top/format'
import { CardHead } from '../contract/section-frame'
import { rateText } from '../contract/format'

const CHANNELS = ['nabdi', 'online', 'walkin']
const MSG = { nabdi: 'nabdi', online: 'online', walkin: 'walkIn' }
const ICON = { nabdi: 'magic-star', online: 'global', walkin: 'profile-2-user' }
const REPLY_MINUTES = 15

const offAfter = (off, channel, on) => {
  const s = new Set(off)
  if (on) s.delete(channel)
  else s.add(channel)
  return CHANNELS.filter((c) => s.has(c))
}

function CopyLink({ url }) {
  const t = useTranslations('settings')
  const shown = url.replace(/^https?:\/\//, '')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      notify.success(t('toasts.copied.title'), { description: t('toasts.copied.body') })
    } catch {
      notify.error(t('toasts.copyFailed.title'), { description: t('toasts.copyFailed.body') })
    }
  }
  return (
    // Figma 2025:5723 / EN 2031:20786: «انسخ» / Copy at the start, the URL after it.
    <div className="flex items-center gap-2 rounded-md bg-muted px-2.5 py-2">
      <Button variant="outline" size="sm" data-tour="channel-copy" onClick={copy}>
        <Icon name="copy" size={16} />
        {t('channels.online.copy')}
      </Button>
      <span dir="ltr" className="min-w-0 flex-1 truncate text-start type-caption text-foreground select-all">
        {shown}
      </span>
    </div>
  )
}

function ChannelCard({ card, on, canMaster, onToggle, tour }) {
  const t = useTranslations('settings.channels')
  const ts = useTranslations('settings')
  const m = MSG[card.key]
  const commission = card.rate ? t('commissionRate', { rate: rateText(card.rate) }) : t('none')
  const sw = (
    <Switch
      size="sm"
      checked={on}
      onCheckedChange={onToggle}
      disabled={!canMaster}
      tabIndex={canMaster ? undefined : -1}
      aria-hidden={canMaster ? undefined : true}
      aria-label={`${t('channelOn')} · ${t(`${m}.title`)}`}
    />
  )
  return (
    <Card data-tour={tour} className="h-full gap-3">
      <CardHead icon={ICON[card.key]} title={t(`${m}.title`)} />
      <p className="type-body-sm text-muted-foreground">{t(`${m}.desc`)}</p>
      <p className="type-label-sm text-primary">{t('stat', { count: card.bookings30d, pct: String(card.share) })}</p>
      <div className="flex flex-col">
        {card.key === 'nabdi' ? (
          <>
            <InfoRow label={t('nabdi.reply')} value={t('nabdi.replyValue', { minutes: String(REPLY_MINUTES) })} />
            <InfoRow label={t('commission')} value={commission} />
          </>
        ) : (
          <>
            <InfoRow label={t('commission')} value={commission} />
            <InfoRow label={t('payment')} value={t(`${m}.paymentValue`)} />
          </>
        )}
      </div>
      {card.embed && <CopyLink url={card.embed} />}
      <div className="mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-border pt-3">
        <span className="type-label-sm text-foreground">{t('channelOn')}</span>
        {canMaster ? (
          sw
        ) : (
          <Blocked reason={ts('readOnlyTip')} label={t('channelOn')}>
            {sw}
          </Blocked>
        )}
      </div>
    </Card>
  )
}

const COLS = 'grid grid-cols-[minmax(8rem,1fr)_repeat(3,5.5rem)] items-center md:grid-cols-[minmax(0,1fr)_repeat(3,9.375rem)]'

export function ChannelsView({ data }) {
  const t = useTranslations('settings.channels')
  const ts = useTranslations('settings')
  const locale = useLocale()
  const { run } = useModuleAction('settings')
  const server = data.branches
  const [branches, setBranches] = React.useState(server)
  const [seen, setSeen] = React.useState(server)
  if (seen !== server) {
    setSeen(server)
    setBranches(server)
  }
  const onAnywhere = (c) => branches.some((b) => !b.channelsOff.includes(c))

  const save = async (channel, on, branchId) => {
    const prev = branches
    setBranches(branches.map((b) => (branchId == null || b.id === branchId ? { ...b, channelsOff: offAfter(b.channelsOff, channel, on) } : b)))
    const res = await run('channel', branchId == null ? { channel, on } : { channel, on, branchId })
    if (!res) setBranches(prev)
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-3">
        {data.cards.map((card, i) => (
          <ChannelCard key={card.key} tour={i === 0 ? 'channel-card' : undefined} card={card} on={onAnywhere(card.key)} canMaster={data.rights.channelsMaster} onToggle={(on) => save(card.key, on)} />
        ))}
      </div>

      <Card className="gap-0 overflow-x-auto p-0 md:p-0">
        <div role="table" aria-label={ts('heads.channels.title')} className="min-w-[24rem]">
          <div role="row" className={cn(COLS, 'bg-muted px-4 py-2.5')}>
            <span role="columnheader" className="type-label-sm text-muted-foreground">
              {t('table.branch')}
            </span>
            {CHANNELS.map((c) => (
              <span key={c} role="columnheader" className="text-center type-label-sm text-muted-foreground">
                {t(`table.${MSG[c]}`)}
              </span>
            ))}
          </div>
          {branches.map((b, i) => {
            const name = pick(b.name, locale)
            return (
              <div key={b.id} role="row" data-tour={i === 0 ? 'channel-branch' : undefined} className={cn(COLS, 'min-h-11 border-t border-border px-4 py-3')}>
                <div role="rowheader" className="flex min-w-0 flex-col gap-0.5 pe-3">
                  <span className="type-label-sm text-foreground">{name}</span>
                  {b.paused && <span className="type-caption text-muted-foreground">{t('table.pausedNote', { date: dayMonth(b.paused.until, locale) })}</span>}
                </div>
                {CHANNELS.map((c) => {
                  const on = !b.channelsOff.includes(c)
                  const label = t('switchLabel', { channel: t(`table.${MSG[c]}`), branch: name })
                  const last = on && CHANNELS.every((x) => x === c || b.channelsOff.includes(x))
                  const reason = !b.canEdit ? ts('readOnlyTip') : last ? ts('errors.lastChannel') : null
                  const sw = (
                    <Switch
                      size="sm"
                      checked={on}
                      onCheckedChange={(v) => save(c, v, b.id)}
                      disabled={Boolean(reason)}
                      tabIndex={reason ? -1 : undefined}
                      aria-hidden={reason ? true : undefined}
                      aria-label={label}
                    />
                  )
                  return (
                    <span key={c} role="cell" className="flex items-center justify-center">
                      {reason ? (
                        <Blocked reason={reason} label={label}>
                          {sw}
                        </Blocked>
                      ) : (
                        sw
                      )}
                    </span>
                  )
                })}
              </div>
            )
          })}
        </div>
      </Card>

      <Alert variant="info">
        <AlertDescription>{t('note')}</AlertDescription>
      </Alert>
    </div>
  )
}
