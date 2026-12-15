'use client'

// Send plan dialog (38:19908 / EN 41:25740, WAVE2_MAP §3.2). DS Dialog sm (Bottom Sheet below md):
//   «نرسل الخطة لمحمد؟» · body · rows «إجمالي الخطة» 2,590.00 · «الصافي لك» 2,266.25 (primary) ·
//   caption «نرسلها عبر تطبيق نبضي ورسالة نصية وواتساب.» (built from the checked channels) · «تراجع» · «أرسل الخطة».
import { useLocale, useTranslations } from 'next-intl'
import { formatMoney } from '@/lib/money'
import { Button } from '@/components/ui/button'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { joinChannels } from './case-format'

/** sex: 'f' | 'm' | 'other' — the body is gendered by the patient (AR «توافق/يوافق», EN she/he/they). */
export function SendPlanDialog({ open, onOpenChange, name, sex = 'other', totals, channels = [], onConfirm, pending }) {
  const t = useTranslations('bookings.dialogs.sendPlan')
  const locale = useLocale()
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('body', { sex })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <dl className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('total')}</dt>
              <dd className="type-label tabular-nums text-foreground">
                <bdi>{formatMoney(totals.gross, locale)}</bdi>
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="type-body-sm text-muted-foreground">{t('net')}</dt>
              <dd className="type-label tabular-nums text-primary">
                <bdi>{formatMoney(totals.earn, locale)}</bdi>
              </dd>
            </div>
          </dl>
          <p className="type-caption text-muted-foreground">{t('via', { channels: joinChannels(channels, locale) })}</p>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="sendplan-confirm" onClick={onConfirm} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
