'use client'

// Pause bookings dialog (Shell 11:2781 / EN 13:11528): DS Dialog default (512, p-6 gap-5) — Bottom Sheet below md.
// Header Title + description + close X · body = 3 Choice Rows with Radio (gap 4; «لين أرجّعه بنفسي» selected by
// default) · footer Cancel (Outline) + «أوقف الاستقبال» (primary rightmost in both languages).
// Times are computed by the caller: `hourAt` = now + 1 h, `tomorrowAt` = tomorrow's opening time from the branch schedule.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { formatTime } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { RadioGroup } from '@/components/ui/radio-group'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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

/** Pause options. `until` values passed to onConfirm. */
export const PAUSE_UNTIL = { manual: 'manual', hour: 'hour', endOfDay: 'end-of-day' }

// Figma demo times: 11:40 AM and 8:00 AM Riyadh on the demo day.
const DEMO_HOUR_AT = '2026-12-13T11:40:00+03:00'
const DEMO_TOMORROW_AT = '2026-12-14T08:00:00+03:00'

/**
 * open / onOpenChange: controlled. onConfirm(until, resumeAt|null). hourAt / tomorrowAt: ISO date-times.
 * children: optional <ResponsiveDialogTrigger> (the dialog is usually opened by the Bookings status switch).
 */
export function PauseDialog({ open, onOpenChange, onConfirm, hourAt = DEMO_HOUR_AT, tomorrowAt = DEMO_TOMORROW_AT, children }) {
  const t = useTranslations('shell.pause')
  const locale = useLocale()
  const [until, setUntil] = React.useState(PAUSE_UNTIL.manual)
  const time = (iso) => ({ time: formatTime(iso, locale), t: (c) => <bdi>{c}</bdi> })

  const handleOpenChange = (next) => {
    if (!next) setUntil(PAUSE_UNTIL.manual) // opens on the default option next time
    onOpenChange?.(next)
  }

  const confirm = () => {
    const resumeAt = until === PAUSE_UNTIL.hour ? hourAt : until === PAUSE_UNTIL.endOfDay ? tomorrowAt : null
    onConfirm?.(until, resumeAt)
    handleOpenChange(false)
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={handleOpenChange}>
      {children}
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <RadioGroup value={until} onValueChange={setUntil} className="gap-4" data-tour="pause-options">
            <ChoiceRow control="radio" value={PAUSE_UNTIL.manual} label={t('untilResume')} description={t('untilResumeDesc')} />
            <ChoiceRow control="radio" value={PAUSE_UNTIL.hour} label={t('hour')} description={t.rich('hourDesc', time(hourAt))} />
            <ChoiceRow control="radio" value={PAUSE_UNTIL.endOfDay} label={t('endOfDay')} description={t.rich('endOfDayDesc', time(tomorrowAt))} />
          </RadioGroup>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline">{t('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button onClick={confirm} data-tour="pause-confirm">
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
