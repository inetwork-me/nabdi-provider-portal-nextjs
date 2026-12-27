'use client'

// Contract & commission (AR 2024:3482 / EN 2031:16680; 768 2024:4000 / 2031:17379; WAVE6_MAP Pass B, §7.10, Q36).
// Read-only: 2 equal cards (Contract · Account manager, actions pinned bottom), the commission card (rates from the org
// contract, never hard-coded) and the worked example (breakdown of 250.00, Nabdi online) in a default Alert.
// «اطلب تعديل» / «راسله» open the Help Support dialog (useSupport, topic «الحساب والإعدادات»; «راسله» adds the manager
// name to the description; Q36).
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { primaryRightmost } from '@/lib/reading-order'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useSupport } from '@/components/portal/help/support-provider'
import { InfoRow } from '@/components/portal/settings/shared/settings-card'
import { CardHead } from './section-frame'
import { commissionRows, hijriText, rateText } from './format'

/** Opens the Support dialog (Q36); outside the provider it falls back to /help?support=1. */
function SupportButton({ variant = 'default', icon, label, preset, tour }) {
  const support = useSupport()
  const content = (
    <>
      <Icon name={icon} size={16} />
      {label}
    </>
  )
  if (!support)
    return (
      <Button variant={variant} size="sm" asChild data-tour={tour}>
        <Link href="/help?support=1">{content}</Link>
      </Button>
    )
  return (
    <Button variant={variant} size="sm" data-tour={tour} onClick={() => support.open(preset)}>
      {content}
    </Button>
  )
}

export function ContractView({ data }) {
  const t = useTranslations('settings.contract')
  const locale = useLocale()
  const { contract, manager, rates, example } = data
  const managerName = manager ? pick(manager.name, locale) : undefined
  const num = (h) => formatMoney(h, locale, { currency: false })
  const actions = primaryRightmost(
    [
      <SupportButton key="msg" tour="contract-message" variant="outline" icon="message-text" label={t('manager.message')} preset={{ topic: 'settings', managerName }} />,
      <SupportButton key="req" tour="contract-request" icon="edit-2" label={t('manager.request')} preset={{ topic: 'settings' }} />,
    ],
    locale,
  )
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="h-full gap-2" data-tour="contract-card">
          <CardHead
            title={t('card.title')}
            badge={
              contract.status === 'active' ? (
                <Badge variant="success" tone="soft">
                  {t('card.active')}
                </Badge>
              ) : null
            }
            className="mb-2"
          />
          <InfoRow label={t('card.no')} value={<span dir="ltr">{contract.no}</span>} />
          <InfoRow label={t('card.start')} value={hijriText(contract.startHijri, locale)} />
          <InfoRow label={t('card.renew')} value={hijriText(contract.renewsHijri, locale)} />
          <InfoRow label={t('card.settlement')} value={t('card.settlementValue')} />
          <InfoRow label={t('card.notice')} value={t('card.noticeValue', { days: contract.noticeDays ?? 60 })} />
        </Card>
        <Card className="h-full gap-4" data-tour="contract-manager">
          <CardHead title={t('manager.title')} />
          {manager && (
            <div className="flex items-center gap-3">
              <Avatar initials={pick(manager.initials, locale)} />
              <div className="flex min-w-0 flex-col">
                <span className="type-label text-foreground">{pick(manager.name, locale)}</span>
                <span className="type-caption text-muted-foreground">{pick(manager.title, locale)}</span>
              </div>
            </div>
          )}
          <p className="type-body-sm text-muted-foreground">{t('manager.body')}</p>
          <div className="mt-auto flex flex-wrap items-center gap-2">{actions}</div>
        </Card>
      </div>

      <Card data-tour="contract-rates" className="gap-0 overflow-hidden p-0 md:p-0">
        <h2 className="px-5 py-5 type-title text-foreground md:px-6">{t('commission.title')}</h2>
        <ul>
          {commissionRows(rates).map((r) => (
            <li key={r.key} className="flex min-h-11 items-center gap-4 border-t border-border px-5 py-3">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="type-label-sm text-foreground">{t(`commission.${r.key}.name`)}</span>
                <span className="type-caption text-muted-foreground">{t(`commission.${r.key}.note`)}</span>
              </div>
              <span className="shrink-0 type-label text-primary tabular-nums">{t('commission.rate', { rate: rateText(r.rate) })}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Alert icon="info-circle">
        <AlertTitle className="text-foreground">
          {t('example', { price: num(example.gross), commission: num(example.commission), commissionVat: num(example.commissionVat ?? 0), fee: num(example.paymentFee), feeVat: num(example.paymentFeeVat ?? 0), net: num(example.earn) })}
        </AlertTitle>
      </Alert>
    </div>
  )
}
