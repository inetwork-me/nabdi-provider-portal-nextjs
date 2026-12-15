'use client'

// Reschedule (31:10635 / EN 35:24718, 720 wide; WAVE2_MAP §3.1). ResponsiveDialog lg: title, description, muted
// «الموعد الحالي: …» box, DS TimeSlotPicker (doctor name as title, week from Sunday, slots from slotsFor via the
// rescheduleSlots Server Function; booked / past / Friday disabled), Checkbox «بلّغ المريض بالموعد الجديد» with the
// patient's channels, footer «تراجع» · «احفظ الموعد الجديد». → toast «تغيّر الموعد» «الموعد الجديد …».
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { addDays } from '@/lib/dates'
import { atRiyadh, dayOf } from '@/lib/domain/bookings'
import { weekStart } from '@/lib/domain/settlement'
import { pick } from '@/lib/format'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Spinner } from '@/components/ui/spinner'
import { TimeSlotPicker } from '@/components/nabdi/time-slot-picker'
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
import { nameOf, sexOf, useBookingFormat } from '../requests/format'
import { rescheduleSlots } from './slots-action'

const DAYS = 35
const NOTIFY_ORDER = ['sms', 'whatsapp', 'app']

/** <RescheduleDialog booking={joined | null} serverNow onOpenChange /> — open while `booking` is set. */
export function RescheduleDialog({ booking, serverNow, onOpenChange }) {
  const t = useTranslations('bookings.dialogs.reschedule')
  const tt = useTranslations('bookings.toasts.bookings')
  const f = useBookingFormat()
  const { locale } = f
  const { run, pending } = useBookingAction()
  const [shown, setShown] = React.useState(booking)
  if (booking && booking !== shown) setShown(booking)
  const b = booking ?? shown
  const today = dayOf(serverNow)
  const from = weekStart(today)

  const [slots, setSlots] = React.useState(null)
  const [date, setDate] = React.useState(null)
  const [time, setTime] = React.useState(null)
  const [notify, setNotify] = React.useState(true)
  const id = React.useId()

  React.useEffect(() => {
    if (!booking) return undefined
    let live = true
    rescheduleSlots({ bookingId: booking.id, from, days: DAYS }).then((res) => {
      if (!live) return
      setSlots(res ?? {})
      // Default day: the first day from tomorrow with a free slot.
      for (let i = 1; i < DAYS; i++) {
        const d = addDays(today, i)
        const s = res?.[d]
        if (s && !s.closed && [...s.morning, ...s.evening].some((x) => !x.booked)) {
          setDate(d)
          break
        }
      }
    })
    return () => {
      live = false
    }
  }, [booking, from, today])

  const close = (open) => {
    if (!open) {
      setSlots(null)
      setDate(null)
      setTime(null)
      setNotify(true)
    }
    onOpenChange?.(open)
  }

  const dayDisabled = (d) => {
    const s = slots?.[d]
    return !s || d < today || s.closed || ![...s.morning, ...s.evening].some((x) => !x.booked)
  }
  const ch = b?.patient?.channels ?? {}
  const list = NOTIFY_ORDER.filter((k) => ch[k])
  // EN as drawn (31:10635): "… and Nabdi app" (no article).
  const listText = f.channelList(list, { by: false }).replace('the Nabdi app', 'Nabdi app')
  const notifySub = ch.email ? listText : t('noEmail', { list: listText, sex: sexOf(b?.patient) })

  const confirm = async () => {
    const startsAt = atRiyadh(date, time)
    const res = await run('reschedule', { id: b.id, startsAt, notify }, { success: [tt('rescheduled'), tt('rescheduledBody', { when: f.when(startsAt) })] })
    if (res) close(false)
  }

  return (
    <ResponsiveDialog open={Boolean(booking)} onOpenChange={close}>
      <ResponsiveDialogContent size="lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name: nameOf(b?.patient, locale) })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { sex: sexOf(b?.patient) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          {b && <div className="rounded-lg bg-muted px-4 py-3 type-body-sm text-foreground">{t('current', { when: f.when(b.startsAt) })}</div>}
          {slots ? (
            <TimeSlotPicker
              data-tour="reschedule-slots"
              key={b?.id}
              className="max-w-none shadow-none"
              title={pick(b?.doctor?.name, locale)}
              start={from}
              minDate={from}
              date={date}
              onDateChange={(d) => {
                setDate(d)
                setTime(null)
              }}
              time={time}
              onTimeChange={setTime}
              getSlots={(d) => slots[d] ?? { morning: [], evening: [] }}
              isDayDisabled={dayDisabled}
              showContinue={false}
              strikeBooked={false}
              slotColumns={4}
            />
          ) : (
            <div role="status" className="flex items-center justify-center gap-2 rounded-xl border border-border py-16 type-body-sm text-muted-foreground">
              <Spinner decorative />
              {t('loading')}
            </div>
          )}
          <label htmlFor={`${id}-notify`} className="flex min-h-11 cursor-pointer items-start gap-3">
            <Checkbox id={`${id}-notify`} className="mt-1" checked={notify} onCheckedChange={(v) => setNotify(v === true)} aria-describedby={`${id}-sub`} />
            <span className="flex flex-col gap-0.5">
              <span className="type-body-sm text-foreground">{t('notify')}</span>
              <span id={`${id}-sub`} className="type-caption text-muted-foreground">
                {notifySub}
              </span>
            </span>
          </label>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="reschedule-save" onClick={confirm} disabled={!date || !time} loading={pending}>
            {t('confirm')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
