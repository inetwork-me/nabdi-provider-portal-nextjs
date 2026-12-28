'use client'

// New booking /bookings/new (29:9575 · content 29:9824 / EN 35:21122; 768 29:10641). Page top = crumbs only.
// Stepper card (5 steps, «المريض · الخدمة · الطبيب · الموعد · التأكيد»; done steps link back; compact under lg as
// in the 768 frame), then the main card (the step) + the «ملخص الحجز» side card, and the footer under the main card:
// Outline «رجوع» + primary («كمّل» / «كمّل للتأكيد» / «أكّد الحجز»), primary rightmost in Arabic, last in English.
// «أكّد الحجز» → POST create → (send-details to the ticked channels) → toast «انحجز الموعد» → /bookings/:id.
// The slots are the chosen channel's (?channel=): online / Nabdi keep the branch's notice rules. A time the server
// refuses (taken meanwhile, past, closed, not offered) sends the user back to the time step with fresh slots.
// Role-only (flow new-booking): other roles (doctor, accountant) get a notice on top and every step's primary stays
// visible but disabled with the forbidden tooltip, so nobody walks four steps into a 403.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { primaryRightmost } from '@/lib/reading-order'
import { notify } from '@/components/nabdi/notify'
import { useBookingAction } from '@/hooks/use-booking-action'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Stepper } from '@/components/nabdi/stepper'
import { usePageContext } from '@/components/portal/pages/page-context'
import { allowed } from '@/components/portal/pages/route-top'
import { BookingSummaryCard } from './booking-summary-card'
import { Blocked, ConfirmStep, DoctorStep, PatientStep, ServiceStep, TimeStep } from './booking-steps'

const STEPS = ['patient', 'service', 'doctor', 'time', 'confirm']
const SEND_KEYS = ['sms', 'whatsapp', 'email', 'app']
/** create errors about the picked time: back to step 4 to pick another one. */
const SLOT_ERRORS = ['slotTaken', 'slotUnavailable', 'slotPast', 'closedDay', 'channelOff']

// 768 compact stepper (86:24899 / 86:25381): DS Stepper compact, Progress = k / total (lead decision §D.6).

export function NewBookingView({ data }) {
  const locale = useLocale()
  const t = useTranslations('bookings.newBooking')
  const tt = useTranslations('bookings.toasts.created')
  const tErr = useTranslations('common.errors')
  const router = useRouter()
  const { role } = usePageContext()
  const tb = useTranslations('bookings.errors')
  const { run, pending, errorText } = useBookingAction()
  const [routing, startTransition] = React.useTransition()
  const { prefill } = data

  const [patientId, setPatientId] = React.useState(prefill.patient)
  const [serviceId, setServiceId] = React.useState(prefill.service)
  const [doctorId, setDoctorId] = React.useState(prefill.doctor)
  const [date, setDate] = React.useState(prefill.date)
  const [time, setTime] = React.useState(null)
  const [channel, setChannel] = React.useState('walkin')
  const [note, setNote] = React.useState('')
  const [send, setSend] = React.useState(null)
  // A prefilled link (e.g. ?patient=&service=&doctor=&date=) opens on the first step still to do.
  const [step, setStep] = React.useState(() => {
    const i = [prefill.patient, prefill.service, prefill.doctor].findIndex((v) => !v)
    return i < 0 ? 3 : i
  })
  const mainRef = React.useRef(null)

  const patient = data.patients.find((p) => p.id === patientId) ?? null
  const service = data.services.find((x) => x.id === serviceId) ?? null
  const doctor = data.doctors.find((d) => d.id === doctorId) ?? null
  const prefDoctor = data.doctors.find((d) => d.id === prefill.doctor)
  const services = prefDoctor ? data.services.filter((x) => x.clinicId === prefDoctor.clinicId) : data.services
  const clinicDoctors = service ? data.doctors.filter((d) => d.clinicId === service.clinicId) : []
  const sameChannel = (data.channel ?? 'walkin') === channel
  const nextFreeReady = Boolean(service) && data.serviceId === service.id && data.nextFree && sameChannel
  const slotsReady = Boolean(service && doctor) && data.slotsKey === `${doctor.id}|${service.id}` && sameChannel

  // The server computes next-free slots (?service=) and the picker's slots (?doctor=) for what is chosen.
  React.useEffect(() => {
    const params = new URLSearchParams()
    if (serviceId) params.set('service', serviceId)
    if (serviceId && doctorId) params.set('doctor', doctorId)
    if (channel !== 'walkin') params.set('channel', channel)
    if (prefill.date) params.set('date', prefill.date)
    if (prefill.patient) params.set('patient', prefill.patient)
    const want = `${serviceId ?? ''}|${serviceId && doctorId ? doctorId : ''}|${channel}`
    const have = `${data.serviceId ?? ''}|${data.slotsKey?.split('|')[0] ?? ''}|${data.channel ?? 'walkin'}`
    if (want === have) return
    const qs = params.toString()
    startTransition(() => router.replace(qs ? `/bookings/new?${qs}` : '/bookings/new', { scroll: false }))
  }, [serviceId, doctorId, channel, data.serviceId, data.slotsKey, data.channel, prefill.date, prefill.patient, router])

  // Entering step 4: default day = the prefilled date when it has room, else the doctor's next free day.
  const freeOn = React.useCallback(
    (iso) => {
      const s = data.slots?.[iso]
      return s && !s.closed && [...s.morning, ...s.evening].some((x) => !x.booked)
    },
    [data.slots],
  )
  React.useEffect(() => {
    if (step !== 3 || !slotsReady || (date && freeOn(date))) return
    const nf = data.nextFree?.[doctorId]
    const first = nf?.date ?? Object.keys(data.slots ?? {}).find((d) => d >= data.today && freeOn(d)) ?? null
    setDate(first) // eslint-disable-line react-hooks/set-state-in-effect -- syncs a default once the server slots arrive
  }, [step, slotsReady, date, freeOn, data.nextFree, data.slots, data.today, doctorId])

  // Another channel (or fresh slots after a refresh): a picked time the new slots don't offer is cleared, and the
  // Confirm step goes back to the time step so the user picks one that can be booked.
  React.useEffect(() => {
    if (!slotsReady || !date || !time) return
    const day = data.slots?.[date]
    const ok = day && !day.closed && [...day.morning, ...day.evening].some((x) => x.time === time && !x.booked)
    if (ok) return
    setTime(null) // eslint-disable-line react-hooks/set-state-in-effect -- the slots changed under the picked time
    if (step === 4) setStep(3)
  }, [slotsReady, date, time, data.slots, step])

  const pickService = (id) => {
    setServiceId(id)
    const s = data.services.find((x) => x.id === id)
    if (doctor && s && doctor.clinicId !== s.clinicId) setDoctorId(null)
    setTime(null)
  }
  const pickDoctor = (id) => {
    setDoctorId(id)
    setTime(null)
  }
  const pickDate = (iso) => {
    setDate(iso)
    setTime(null)
  }

  const sendKeys = send ?? SEND_KEYS.filter((k) => patient?.channels?.[k])
  const canNext = [Boolean(patient), Boolean(service), Boolean(doctor) && nextFreeReady, Boolean(date && time) && slotsReady, true][step]
  const canConfirm = allowed(role, { flow: 'new-booking' })

  const goTo = (i) => {
    setStep(i)
    requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: false }))
  }

  const confirm = async () => {
    let res = null
    try {
      res = await run(
        'create',
        { patientId, serviceId, doctorId, startsAt: `${date}T${time}:00+03:00`, channel, note: note.trim() || undefined },
        { refresh: false, silent: true },
      )
    } catch (e) {
      notify.error(e.code === 'channelOff' ? tb('channelOff', { channel }) : errorText(e.code))
      // The time can't be booked (taken since the page loaded, past, closed, not offered): back to the time step
      // with fresh slots. Other errors keep the user on Confirm.
      if (SLOT_ERRORS.includes(e.code)) {
        setTime(null)
        goTo(3)
      }
      router.refresh()
      return
    }
    if (!res?.booking) return
    const keys = sendKeys.filter((k) => patient?.channels?.[k])
    let sent = false
    if (keys.length) sent = Boolean(await run('send-details', { id: res.booking.id, channels: keys }, { refresh: false }))
    notify.success(tt('title'), { description: sent ? tt('body', { name: pick(patient.name, locale) }) : tt('bodyNoSend') })
    router.push(`/bookings/${res.booking.id}`)
  }

  const primaryLabel = step === 4 ? t('actions.confirm') : step === 3 ? t('actions.toConfirm') : t('actions.next')
  const primary =
    !canConfirm ? (
      <Blocked key="primary" reason={tErr('forbidden')} label={primaryLabel}>
        <Button data-tour="booking-confirm" disabled tabIndex={-1} aria-hidden="true">
          {step === 4 && <Icon name="tick-circle" />}
          {primaryLabel}
          {step < 4 && <Icon name="arrow-right-2" />}
        </Button>
      </Blocked>
    ) : (
      <Button
        key="primary"
        data-tour="booking-confirm"
        disabled={!canNext}
        loading={step === 4 && pending}
        onClick={() => (step === 4 ? confirm() : goTo(step + 1))}
      >
        {step === 4 && <Icon name="tick-circle" />}
        {primaryLabel}
        {step < 4 && <Icon name="arrow-right-2" />}
      </Button>
    )
  const back =
    step > 0 ? (
      <Button key="back" variant="outline" onClick={() => goTo(step - 1)} disabled={pending}>
        <Icon name="arrow-left-2" />
        {t('actions.back')}
      </Button>
    ) : null

  return (
    <div className="flex min-w-0 flex-col gap-6" aria-busy={routing || undefined}>
      {!canConfirm && (
        <Alert variant="warning">
          <AlertTitle>{t('noAccess.title')}</AlertTitle>
          <AlertDescription>{t('noAccess.body')}</AlertDescription>
        </Alert>
      )}
      {/* Wave 7 tour «new-booking»: the steps bar stands in for a step that isn't open yet (engine fallback anchor). */}
      <Card data-tour-fallback="booking-service booking-doctor booking-time" className="py-5 md:px-6 md:py-5">
        <Stepper
          variant="horizontal"
          align="edges"
          className="hidden lg:flex"
          label={t('stepsLabel')}
          steps={STEPS.map((k) => ({ label: t(`steps.${k}`) }))}
          current={step}
          onStepClick={pending || !canConfirm ? undefined : goTo}
        />
        <Stepper variant="compact" className="lg:hidden" steps={STEPS.map((k) => ({ label: t(`steps.${k}`) }))} current={step} />
      </Card>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:grid-rows-[auto_1fr] lg:gap-4 lg:[grid-template-areas:'main_side'_'footer_side'] [grid-template-areas:'main'_'side'_'footer']">
        <section
          ref={mainRef}
          tabIndex={-1}
          aria-label={t(`steps.${STEPS[step]}`)}
          className="outline-none [grid-area:main]"
        >
          <Card className="gap-5 md:p-6">
            {step === 0 && <PatientStep patients={data.patients} value={patientId} onChange={setPatientId} />}
            {step === 1 && <ServiceStep services={services} value={serviceId} onChange={pickService} />}
            {step === 2 && <DoctorStep doctors={clinicDoctors} nextFree={data.nextFree} loading={!nextFreeReady} value={doctorId} onChange={pickDoctor} />}
            {step === 3 && (
              <TimeStep
                doctor={doctor}
                slots={slotsReady ? data.slots : null}
                loading={!slotsReady}
                today={data.today}
                windowEnd={data.windowEnd}
                date={date}
                onDate={pickDate}
                time={time}
                onTime={setTime}
              />
            )}
            {step === 4 && (
              <ConfirmStep patient={patient} service={service} doctor={doctor} date={date} time={time} channel={channel} note={note} send={sendKeys} onSend={setSend} />
            )}
          </Card>
        </section>

        <aside className="[grid-area:side]">
          <BookingSummaryCard
            patient={patient}
            service={service}
            doctor={doctor}
            date={date}
            time={time}
            channel={channel}
            onChannel={setChannel}
            note={note}
            onNote={setNote}
          />
        </aside>

        <div className={cn('flex flex-wrap items-center gap-3 [grid-area:footer] ltr:justify-end rtl:justify-start')}>{primaryRightmost([back, primary].filter(Boolean), locale)}</div>
      </div>
    </div>
  )
}
