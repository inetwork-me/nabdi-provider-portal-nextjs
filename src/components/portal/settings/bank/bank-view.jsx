'use client'

// Bank & collection (AR 2024:4369 / EN 2031:17922; 768 2024:4839 / 2031:18645; WAVE6_MAP Pass B, §7.2, Q29–Q31, Q45).
// Two equal-height cards (account 440 / methods 392 wide, as drawn): «حساب التسويات» (masked IBAN only, last / next settlement, change steps, «غيّر الحساب» pinned bottom)
// and «طرق الدفع للمرضى» (6 method switches that save at once; bank transfer locked; at least one online method stays on).
// A pending change shows a warning note right under the card head (v1.1 #16, C 2049:29624), the next settlement gets the
// «تنزل في الحساب القديم اللي آخره …» caption, and «غيّر الحساب» is disabled; a rejected one shows the destructive note.
// Org-wide controls are disabled with «هذي لمدير النظام بس» for everyone but an admin on every branch (Q28).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { ONLINE_METHODS } from '@/lib/domain/settings'
import { useModuleAction } from '@/hooks/use-module-action'
import { Icon } from '@/components/icons'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { notify } from '@/components/nabdi/notify'
import { IconTile } from '@/components/portal/icon-tile'
import { StepList } from '@/components/portal/step-list'
import { Blocked } from '@/components/portal/bookings/case/blocked'
import { InfoRow, ReadOnlyTip } from '@/components/portal/settings/shared/settings-card'
import { dayMonth } from '@/components/portal/finance/top/format'
import { CardHead } from '../contract/section-frame'
import { ChangeBankDialog } from './change-bank-dialog'

const METHODS = [
  { key: 'mada', icon: 'card' },
  { key: 'cards', icon: 'card' },
  // Figma names the layer `setting-2` but draws the card glyph (map §0.4): card.
  { key: 'applePay', icon: 'card' },
  { key: 'tamara', icon: 'wallet-money' },
  { key: 'payAtClinic', icon: 'empty-wallet' },
  { key: 'bankTransfer', msg: 'transfer', icon: 'global' },
]

function AccountCard({ data, onChange }) {
  const t = useTranslations('settings.bank')
  const ts = useTranslations('settings')
  const locale = useLocale()
  const { bank, last, next, change, rights } = data
  const pending = change?.status === 'pending'
  const reason = !rights.bankChange ? ts('readOnlyTip') : pending ? t('account.pending', { last4: change.last4 }) : null
  const button = (
    <Button variant="outline" size="sm" data-tour="bank-change" onClick={onChange} disabled={Boolean(reason)} tabIndex={reason ? -1 : undefined} aria-hidden={reason ? true : undefined}>
      <Icon name="edit-2" size={16} />
      {t('change')}
    </Button>
  )
  return (
    <Card data-tour="bank-account" className="h-full gap-3">
      <CardHead
        title={t('account.title')}
        badge={
          bank?.verified ? (
            <Badge variant="success" tone="soft">
              {t('account.verified')}
            </Badge>
          ) : null
        }
      />
      {bank && pending && (
        <Alert variant="warning">
          <AlertDescription>{t('account.pending', { last4: change.last4 })}</AlertDescription>
        </Alert>
      )}
      {bank ? (
        <>
          <div className="flex items-center gap-3">
            <IconTile icon="building-3" />
            <div className="flex min-w-0 flex-col">
              <span className="type-label text-foreground">{pick(bank.name, locale)}</span>
              <span className="type-caption text-muted-foreground">{pick(bank.holder, locale)}</span>
            </div>
          </div>
          <div className="flex flex-col">
            <InfoRow label={t('account.iban')} value={<span dir="ltr">{bank.ibanMasked}</span>} />
            {last && <InfoRow label={t('account.last', { date: dayMonth(last.at, locale) })} value={formatMoney(last.amountHalalas, locale)} />}
            {next && (
              <InfoRow
                label={t('account.next', { date: dayMonth(next.payday, locale) })}
                // Q29: verified, but the new account starts with a later payday → this one still goes to the old account.
                // While a change is pending the next settlement still goes to the current (old) account.
                hint={
                  next.payout?.kind === 'starts'
                    ? t('account.nextOld', { last4: next.payout.previousLast4 })
                    : pending && bank.last4
                      ? t('account.nextOld', { last4: bank.last4 })
                      : undefined
                }
                value={formatMoney(next.amountHalalas, locale)}
              />
            )}
          </div>
          {change?.status === 'rejected' && (
            <Alert variant="destructive">
              <AlertDescription>{t('account.rejected')}</AlertDescription>
            </Alert>
          )}
        </>
      ) : (
        <p className="type-body-sm text-muted-foreground">{ts('readOnlyTip')}</p>
      )}
      <div className="mt-auto flex flex-col gap-3 pt-3">
        <div className="flex flex-col gap-3 rounded-lg bg-muted px-3.5 py-3">
          <span className="type-label-sm text-foreground">{t('steps.title')}</span>
          <StepList size="caption" steps={[t('steps.s1'), t('steps.s2'), t('steps.s3')]} />
        </div>
        <div className="flex">
          {reason ? (
            <Blocked reason={reason} label={t('change')}>
              {button}
            </Blocked>
          ) : (
            button
          )}
        </div>
      </div>
    </Card>
  )
}

function MethodsCard({ data }) {
  const t = useTranslations('settings.bank.methods')
  const te = useTranslations('settings.errors')
  const { run } = useModuleAction('settings')
  const { methods, rights } = data
  const server = React.useMemo(() => Object.fromEntries(METHODS.map((m) => [m.key, Boolean(methods[m.key])])), [methods])
  const [state, setState] = React.useState(server)
  const [seen, setSeen] = React.useState(server)
  if (seen !== server) {
    setSeen(server)
    setState(server)
  }
  const toggle = async (key, on) => {
    const nextState = { ...state, [key]: on }
    if (!ONLINE_METHODS.some((k) => nextState[k])) return notify.error(te('lastMethod'))
    setState(nextState)
    const res = await run('payment-method', { method: key, on })
    if (!res) setState(server)
  }
  return (
    <Card data-tour="bank-methods" className="h-full gap-0 overflow-hidden px-0 pb-0 md:px-0 md:pb-0">
      <CardHead
        title={t('title')}
        badge={
          <Badge variant="success" tone="soft">
            {t('gateway')}
          </Badge>
        }
        className="px-5 pb-3"
      />
      <ul className="flex flex-1 flex-col">
        {METHODS.map((m) => {
          const name = t(`${m.msg ?? m.key}.name`)
          const locked = m.key === 'bankTransfer' && methods.bankTransferLocked
          const reason = locked ? te('methodLocked') : !rights.methods ? te('orgOnly') : null
          const sw = (
            <Switch
              size="sm"
              checked={state[m.key]}
              onCheckedChange={(on) => toggle(m.key, on)}
              disabled={Boolean(reason)}
              aria-label={name}
              tabIndex={reason ? -1 : undefined}
              aria-hidden={reason ? true : undefined}
            />
          )
          return (
            <li key={m.key} className="flex min-h-11 flex-1 items-center gap-3 border-t border-border px-5 py-3">
              <IconTile icon={m.icon} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-label-sm text-foreground">{name}</span>
                <span className="type-caption text-muted-foreground">{t(`${m.msg ?? m.key}.hint`, { pct: String(methods.madaPct ?? '') })}</span>
              </div>
              {reason ? (
                <ReadOnlyTip reason={reason} label={name}>
                  {sw}
                </ReadOnlyTip>
              ) : (
                sw
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function BankView({ data }) {
  const t = useTranslations('settings.bank')
  const [open, setOpen] = React.useState(false)
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {/* Figma 2024:4369: account card 440 · methods card 392 (of 848). */}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,55fr)_minmax(0,49fr)]">
        <AccountCard data={data} onChange={() => setOpen(true)} />
        <MethodsCard data={data} />
      </div>
      <Alert variant="info">
        <AlertDescription>{t('note')}</AlertDescription>
      </Alert>
      {data.rights.bankChange && data.bank && <ChangeBankDialog open={open} onOpenChange={setOpen} data={data} />}
    </div>
  )
}
