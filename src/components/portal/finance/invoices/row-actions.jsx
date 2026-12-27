'use client'

// Invoices row actions (map §2.2): Outline icon buttons 32 (44 below 1024): Send (`send-2`) → Send invoice dialog, and
// ⋯ (`more`) → Menu · Invoice row (AR 2010:5430 / EN 2011:17779, 224 wide; Bottom Sheet below 768):
//   «افتح الفاتورة» (eye) → detail · «أرسل للمريض» (send-2) → Send dialog · «حمّل PDF» (document-download) → A4 print
//   view in a new tab + toast «نزل الملف» · «استرداد» (refresh) → Refund dialog. Refund stays visible but disabled on a
//   fully refunded invoice or without the refund flow (receptionist), as in Waves 2–4.
// DOM order = reading order: AR ⋯ is leftmost (send on its right); EN send first, then ⋯ (both: send, then more).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { useRouter } from '@/i18n/navigation'
import { notify } from '@/components/nabdi/notify'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { openPrint, useFinanceFormat } from './format'
import { useInvoiceOverlays } from './overlays'

export function useDownloadPdf() {
  const tp = useTranslations('finance.toasts.pdf')
  const f = useFinanceFormat()
  return React.useCallback(
    (id) => {
      openPrint(f.locale, id)
      notify.success(tp('title'), { description: tp('body', { format: 'PDF', label: id }) })
    },
    [f.locale, tp],
  )
}

/** rights: { refund, send } from the page (financeRights). */
export function InvoiceRowActions({ row, rights, tour }) {
  const t = useTranslations('finance.invoices')
  const tm = useTranslations('finance.rowMenu')
  const tc = useTranslations('common.errors')
  const router = useRouter()
  const overlays = useInvoiceOverlays()
  const pdf = useDownloadPdf()
  const canRefund = rights.refund && row.status !== 'refunded'

  const sendBtn = (
    <Button variant="outline" size="icon-sm" aria-label={t('rowSend', { id: row.id })} onClick={() => overlays.send(row)} disabled={!rights.send} data-tour={tour ? 'invoice-send' : undefined}>
      <Icon name="send-2" size={16} />
    </Button>
  )
  return (
    <div data-tour={tour} className="flex items-center justify-end gap-2">
      {rights.send ? (
        <SimpleTooltip label={tm('send')}>{sendBtn}</SimpleTooltip>
      ) : (
        <SimpleTooltip label={tc('forbidden')}>
          <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${t('rowSend', { id: row.id })}. ${tc('forbidden')}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {React.cloneElement(sendBtn, { tabIndex: -1, 'aria-hidden': 'true' })}
          </span>
        </SimpleTooltip>
      )}
      <ResponsiveMenu
        title={t('rowMore', { id: row.id })}
        trigger={
          <Button variant="outline" size="icon-sm" aria-label={t('rowMore', { id: row.id })} data-tour={tour ? 'invoice-more' : undefined}>
            <Icon name="more" size={16} />
          </Button>
        }
        items={[
          { key: 'open', label: tm('open'), icon: 'eye', tour: tour ? 'invoice-menu-open' : undefined, onSelect: () => router.push(`/finance/invoices/${row.id}`) },
          { key: 'send', label: tm('send'), icon: 'send-2', disabled: !rights.send, onSelect: () => overlays.send(row) },
          { key: 'pdf', label: tm('pdf'), icon: 'document-download', tour: tour ? 'invoice-menu-pdf' : undefined, onSelect: () => pdf(row.id) },
          { key: 'refund', label: tm('refund'), icon: 'refresh', disabled: !canRefund, tour: tour ? 'invoice-menu-refund' : undefined, onSelect: () => overlays.refund(row) },
        ]}
      />
    </div>
  )
}
