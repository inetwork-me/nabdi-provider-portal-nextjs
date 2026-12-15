'use client'

// Settlement detail page top (2007:2914 / EN 2011:12310; map §1.3): crumbs «الرئيسية › المالية والتسويات › تسوية 26
// جمادى الآخرة» + the actions-only row: Outline «عندي ملاحظة» (message-question) → Issue dialog, Primary «حمّل PDF»
// (document-download) → the A4 print view in a new tab + toast «نزل الملف» «PDF · تسوية 26 جمادى الآخرة».
// Below 1024 (D15): ⋯ menu holding «عندي ملاحظة» + the round PDF button (Figma 768 draws only the PDF button).
// A week still collecting: «عندي ملاحظة» disabled with the reason (server 409 weekOpen). No provider (loading
// fallback) → both inert, disabled.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { primaryRightmost } from '@/lib/reading-order'
import { formatHijri } from '@/lib/dates'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { notify } from '@/components/nabdi/notify'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'
import { PageActions } from '@/components/portal/page-top'
import { useRouteTop } from '@/components/portal/pages/route-top'
import { openPrint, settlementPdfHref } from '../top/format'
import { IssueDialog } from './issue-dialog'

const Ctx = React.createContext(null)
export const useSettlementDetail = () => React.useContext(Ctx)

/** week: weekRow of the page · crumbLabel: «تسوية 26 جمادى الآخرة». */
export function SettlementDetailProvider({ week, crumbLabel, children }) {
  const [open, setOpen] = React.useState(false)
  const value = React.useMemo(() => ({ week, crumbLabel, openIssue: () => setOpen(true) }), [week, crumbLabel])
  return (
    <Ctx.Provider value={value}>
      {children}
      <IssueDialog week={week} open={open} onOpenChange={setOpen} />
    </Ctx.Provider>
  )
}

export function SettlementDetailTop({ crumbLabel }) {
  const t = useTranslations('finance')
  const locale = useLocale()
  const ctx = useSettlementDetail()
  const top = useRouteTop({ crumbLabel: crumbLabel ?? ctx?.crumbLabel })
  if (!top) return null
  // Loading fallback (no provider yet): the week id → «تسوية 26 جمادى الآخرة» as the page will show it.
  const id = top.params?.id
  const crumbs =
    crumbLabel ?? ctx?.crumbLabel
      ? top.crumbs
      : top.crumbs.map((c, i, all) => (i === all.length - 1 && /^\d{4}-\d{2}-\d{2}$/.test(id ?? '') ? { label: t('crumbs.settlement', { date: formatHijri(id, locale, { year: false }) }) } : c))
  const week = ctx?.week
  const open = week?.status === 'collecting'
  const issue = {
    label: t('actions.reportIssue'),
    icon: 'message-question',
    onClick: () => ctx?.openIssue(),
    disabled: !week,
    disabledReason: open ? t('errors.weekOpen') : undefined,
  }
  const pdf = {
    label: t('actions.downloadPdf'),
    icon: 'document-download',
    disabled: !week,
    onClick: () => {
      openPrint(settlementPdfHref(week.week, locale))
      notify.success(t('toasts.pdf.title'), { description: t('toasts.pdf.body', { format: 'PDF', label: ctx.crumbLabel }) })
    },
  }
  const more = t('top.more')
  const menu = (
    <ResponsiveMenu
      key="more"
      title={more}
      trigger={
        <Button variant="outline" size="icon" shape="round" aria-label={more} disabled={!week} data-tour="page-secondary" className="after:absolute after:-inset-1">
          <Icon name="more" size={16} />
        </Button>
      }
      items={[{ key: 'issue', label: issue.label, icon: issue.icon, disabled: Boolean(issue.disabledReason || issue.disabled), onSelect: issue.onClick }]}
    />
  )
  const round = (
    <SimpleTooltip key="pdf" label={pdf.label}>
      <Button size="icon" shape="round" aria-label={pdf.label} disabled={pdf.disabled} onClick={pdf.onClick} className="after:absolute after:-inset-1">
        <Icon name="document-download" size={16} />
      </Button>
    </SimpleTooltip>
  )
  return (
    <>
      <PageCrumbs items={crumbs} />
      <div data-slot="tabs-row" className="flex min-w-0 items-center justify-end gap-4">
        <PageActions actions={{ secondary: issue, primary: pdf }} collapse={false} className="max-lg:hidden" />
        <div className="flex items-center gap-2 lg:hidden">{primaryRightmost([menu, round], locale)}</div>
      </div>
    </>
  )
}
