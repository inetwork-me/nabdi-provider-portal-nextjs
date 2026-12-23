'use client'

// v1.3 «تسحب الاقتراح؟» (B 2090:20667 / EN 2098:21685; sheet 2091:21656 / 2098:22656): the waiting visit goes back as it
// was, the held times are released and the patient is told (POST home-care/withdraw-offer). Buttons «رجوع» Outline +
// «اسحب الاقتراح» primary **Default** (per Figma, not Destructive). AlertDialog md (464) at ≥1024, Bottom Sheet below.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { notify } from '@/components/nabdi/notify'
import { useModuleAction } from '@/hooks/use-module-action'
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
import {
  ResponsiveDialog,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { sexOf, useOfferFormat } from './offer-format'
import { useOfferDialogMode, useVisitToasts } from './cancel-options-dialog'

/** <WithdrawOfferAlert visit open onOpenChange today onDone? /> (visit = visitRow / visitDetail().visit). */
export function WithdrawOfferAlert({ visit, open, onOpenChange, today, onDone }) {
  const t = useTranslations('homeCare.offers.withdraw')
  const f = useOfferFormat(today)
  const toasts = useVisitToasts(today)
  const mode = useOfferDialogMode()
  const { run, pending } = useModuleAction('homeCare')
  if (!visit) return null
  const prac = visit.practitioner
  const p = { first: f.first(visit.patient?.name), sex: sexOf(visit.patient), when: f.when(visit.date, visit.time), pracFirst: prac ? f.first(prac.name) : '' }
  const title = t('title')
  const desc = t(prac ? 'desc' : 'descNoPrac', p)
  const confirm = async (e) => {
    e?.preventDefault?.()
    const res = await run('withdraw-offer', { id: visit.id }, { success: () => toasts.withdrawn(visit) })
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }
  const change = (o) => !pending && onOpenChange?.(o)

  if (mode === 'desktop') {
    return (
      <AlertDialog open={open} onOpenChange={change}>
        <AlertDialogContent size="md">
          <AlertDialogHeader>
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{desc}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{t('keep')}</AlertDialogCancel>
            <AlertDialogAction data-tour="visit-offer-withdraw-confirm" onClick={confirm} disabled={pending}>
              {t('confirm')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )
  }
  return (
    <ResponsiveDialog mode="mobile" open={open} onOpenChange={change}>
      <ResponsiveDialogContent role="alertdialog">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{title}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{desc}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('keep')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="visit-offer-withdraw-confirm" onClick={confirm} disabled={pending} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
