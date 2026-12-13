'use client'

// Bookings status pill (Portal Header 8:1267, between the breadcrumb spacer and the search; WAVE0 map B3).
// rounded-full px-3 py-1.5 gap-2 (36 high): 8 px status dot · Label sm · DS Switch sm (28×16), start → end.
//   Accepting: bg success-soft, text success-soft-foreground, dot success, Switch on.
//   Paused:    bg warning-soft, text warning-soft-foreground, dot warning, Switch off.
// One control: the whole pill is the Switch's label (role="switch", aria-checked from the DS Switch).
// Behaviour (brief §5d): Accepting → switch off opens the Pause dialog; Paused → switch on resumes at once.
// Toasts: paused (warning) / resumed (success) through notify (Shell 12:2530 / 12:2531).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Switch } from '@/components/ui/switch'
import { notify } from '@/components/nabdi/notify'
import { PauseDialog } from '@/components/portal/pause-dialog'

export const BOOKINGS_STATUS = { accepting: 'accepting', paused: 'paused' }

/**
 * pause(until, resumeAt) / resume(): call onStatusChange and show the drawn toast.
 * onStatusChange(next, { until, resumeAt }) — the caller stores the status (Wave 1: server action).
 */
export function useBookingsStatusActions(onStatusChange) {
  const t = useTranslations('shell.toast')
  return React.useMemo(
    () => ({
      pause: (until, resumeAt = null) => {
        onStatusChange?.(BOOKINGS_STATUS.paused, { until, resumeAt })
        notify.warning(t('paused'), { description: t('pausedDesc') })
      },
      resume: () => {
        onStatusChange?.(BOOKINGS_STATUS.accepting, {})
        notify.success(t('resumed'), { description: t('resumedDesc') })
      },
    }),
    [onStatusChange, t],
  )
}

const TONE = {
  accepting: { pill: 'bg-success-soft text-success-soft-foreground', dot: 'bg-success' },
  paused: { pill: 'bg-warning-soft text-warning-soft-foreground', dot: 'bg-warning' },
}

/** Just the pill (no dialog). checked = accepting. onCheckedChange(next). */
export function BookingsStatusPill({ status = BOOKINGS_STATUS.accepting, onCheckedChange, className }) {
  const t = useTranslations('shell.status')
  const id = React.useId()
  const accepting = status === BOOKINGS_STATUS.accepting
  const tone = TONE[accepting ? 'accepting' : 'paused']
  return (
    <label
      htmlFor={id}
      data-slot="bookings-status"
      data-status={status}
      className={cn('inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full px-3 py-1.5', tone.pill, className)}
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', tone.dot)} />
      <span className="type-label-sm whitespace-nowrap max-sm:sr-only">{accepting ? t('accepting') : t('paused')}</span>
      <Switch id={id} size="sm" checked={accepting} onCheckedChange={onCheckedChange} aria-description={t('label')} />
    </label>
  )
}

/**
 * The header control: pill + Pause dialog + toasts. Controlled by `status` / `onStatusChange(next, { until, resumeAt })`.
 * hourAt / tomorrowAt: ISO times shown in the dialog (now + 1 h · tomorrow's opening time).
 */
export function BookingsStatus({ status = BOOKINGS_STATUS.accepting, onStatusChange, hourAt, tomorrowAt, className }) {
  const [open, setOpen] = React.useState(false)
  const { pause, resume } = useBookingsStatusActions(onStatusChange)
  return (
    <>
      <BookingsStatusPill
        status={status}
        className={className}
        onCheckedChange={(on) => (on ? resume() : setOpen(true))}
      />
      <PauseDialog open={open} onOpenChange={setOpen} onConfirm={pause} hourAt={hourAt} tomorrowAt={tomorrowAt} />
    </>
  )
}
