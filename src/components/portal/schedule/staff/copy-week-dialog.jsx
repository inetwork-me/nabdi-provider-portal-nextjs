'use client'

// Alert · Copy last week (AR 2013:5063 / EN 2016:17712; map §3.8). Alert Dialog sm (400; the drawn 440 is off-scale):
// «ننسخ دوام الأسبوع اللي قبل؟» · «ننسخ دوامات 27 جمادى الآخرة إلى 3 رجب على هالأسبوع. الأيام اللي فيها دوام ما
// نغيرها.» · «تراجع» · «انسخ» → copy-week → toast T8 «انتسخ الأسبوع» / «<n> دوام انضاف» (n computed).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { addDays } from '@/lib/dates'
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
import { count, hijriDayLabel } from '../hours/format'

/** weekStart: the Sunday of the week being filled; branchId. */
export function CopyWeekDialog({ open, onOpenChange, weekStart, branchId }) {
  const locale = useLocale()
  const t = useTranslations('schedule.dialogs.copyWeek')
  const tt = useTranslations('schedule.toasts.week')
  const { run, pending } = useModuleAction('schedule')
  const from = hijriDayLabel(addDays(weekStart, -7), locale, { weekday: false })
  const to = hijriDayLabel(addDays(weekStart, -1), locale, { weekday: false })

  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('copy-week', { branchId, weekStart }, { success: (r) => [tt('copied'), tt('copiedBody', count(r.added))] })
    if (res) onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title')}</AlertDialogTitle>
          <AlertDialogDescription>{t('description', { from, to })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('back')}</AlertDialogCancel>
          <AlertDialogAction data-tour="copy-confirm" onClick={confirm} disabled={pending}>
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
