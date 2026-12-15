'use client'

// Paused banner (Shell 11:2092 / EN 13:10917, node 13:10922): first child of the page content while bookings are
// paused. Card p-4 gap-4 rounded-xl bg-warning-soft = DS Alert Warning (borderless inside the card, icon `danger`,
// title Label sm + description Body sm, warning-soft-foreground) + primary Button «رجّع الاستقبال» (`refresh`) at the
// logical end. Below md the button drops under the text, full width (44 px target).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'

/** resumeDisabledReason: the user can't resume (role) — the button is disabled and the reason shows in a tooltip. */
export function PausedBanner({ onResume, resumeDisabledReason, className }) {
  const t = useTranslations('shell.paused')
  return (
    <div
      data-slot="paused-banner"
      data-tour="paused-banner"
      className={cn('flex items-center gap-4 rounded-xl bg-warning-soft p-4 max-md:flex-col max-md:items-stretch', className)}
    >
      <Alert variant="warning" className="flex-1 border-transparent bg-transparent">
        <AlertTitle>{t('title')}</AlertTitle>
        <AlertDescription>{t('description')}</AlertDescription>
      </Alert>
      {resumeDisabledReason ? (
        <SimpleTooltip label={resumeDisabledReason}>
          <span tabIndex={0} className="inline-flex shrink-0 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 max-md:w-full">
            <Button data-tour="paused-resume" disabled aria-description={resumeDisabledReason} className="max-md:w-full">
              <Icon name="refresh" size={16} />
              {t('resume')}
            </Button>
          </span>
        </SimpleTooltip>
      ) : (
        <Button data-tour="paused-resume" onClick={onResume} className="shrink-0">
          <Icon name="refresh" size={16} />
          {t('resume')}
        </Button>
      )}
    </div>
  )
}
