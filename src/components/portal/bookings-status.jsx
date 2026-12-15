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
import { SimpleTooltip } from '@/components/ui/tooltip'
import { notify } from '@/components/nabdi/notify'
import { PauseDialog } from '@/components/portal/pause-dialog'

export const BOOKINGS_STATUS = { accepting: 'accepting', paused: 'paused' }

/**
 * pause(until, resumeAt) / resume(): call onStatusChange and show the drawn toast.
 * onStatusChange(next, { until, resumeAt }) — the caller stores the status (Wave 1: server action). It may be async:
 * the toast waits for it, and a returned `false` (the save failed; the caller shows the error) skips the toast.
 */
export function useBookingsStatusActions(onStatusChange) {
  const t = useTranslations('shell.toast')
  return React.useMemo(
    () => ({
      pause: async (until, resumeAt = null) => {
        if ((await onStatusChange?.(BOOKINGS_STATUS.paused, { until, resumeAt })) === false) return
        notify.warning(t('paused'), { description: t('pausedDesc') })
      },
      resume: async () => {
        if ((await onStatusChange?.(BOOKINGS_STATUS.accepting, {})) === false) return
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

/**
 * Just the pill (no dialog). checked = accepting. onCheckedChange(next).
 * disabledReason: role-only control (brief §6g) — the pill still shows the status, the Switch is disabled and the
 * reason shows in a tooltip.
 */
export function BookingsStatusPill({ status = BOOKINGS_STATUS.accepting, onCheckedChange, disabledReason, className }) {
  const t = useTranslations('shell.status')
  const id = React.useId()
  const accepting = status === BOOKINGS_STATUS.accepting
  const tone = TONE[accepting ? 'accepting' : 'paused']
  const disabled = Boolean(disabledReason)
  const pill = (
    <label
      htmlFor={id}
      data-slot="bookings-status"
      data-tour="bookings-status"
      data-status={status}
      data-disabled={disabled || undefined}
      tabIndex={disabled ? 0 : undefined}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3 py-1.5 outline-none max-sm:gap-1.5 max-sm:px-2.5',
        disabled ? 'cursor-not-allowed focus-visible:ring-[3px] focus-visible:ring-ring/50' : 'cursor-pointer',
        tone.pill,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', tone.dot)} />
      <span className="type-label-sm whitespace-nowrap max-sm:ltr:sr-only">{accepting ? t('accepting') : t('paused')}</span>
      <Switch
        id={id}
        size="sm"
        checked={accepting}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        aria-description={disabled ? `${t('label')} · ${disabledReason}` : t('label')}
      />
    </label>
  )
  return disabled ? <SimpleTooltip label={disabledReason}>{pill}</SimpleTooltip> : pill
}

/**
 * The header control: pill + Pause dialog + toasts. Controlled by `status` / `onStatusChange(next, { until, resumeAt })`.
 * hourAt / tomorrowAt: ISO times shown in the dialog (now + 1 h · tomorrow's opening time).
 */
export function BookingsStatus({ status = BOOKINGS_STATUS.accepting, onStatusChange, hourAt, tomorrowAt, disabledReason, className }) {
  const [open, setOpen] = React.useState(false)
  const { pause, resume } = useBookingsStatusActions(onStatusChange)
  return (
    <>
      <BookingsStatusPill
        status={status}
        className={className}
        disabledReason={disabledReason}
        onCheckedChange={(on) => (on ? resume() : setOpen(true))}
      />
      <PauseDialog open={open} onOpenChange={setOpen} onConfirm={pause} hourAt={hourAt} tomorrowAt={tomorrowAt} />
    </>
  )
}
