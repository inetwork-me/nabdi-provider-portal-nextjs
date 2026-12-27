'use client'

// v1.2 Dialog «توقّف HC-04 عن الخدمة؟» (B 2066:13133 / EN 2073:22626).
// Desc «سيارة مجهزة · [Plate sm] · عليها زيارتين اليوم»; «لين متى» Date Field (shared Hijri Date Picker, today or later) +
// «السبب» Select (صيانة · حادث · سبب ثاني); Radio «وش نسوي بزيارات اليوم؟»: «انقلها لمركبات تغطيها» with the moves
// from out-of-service { check: true } («فيصل القرني 10:30 ص → HC-01 · …») / «خلّها عليها» («تطلع «بدون مركبة» …»);
// the SMS + WhatsApp note; «تراجع» + Destructive «وقّفها» → toast «وقّفنا HC-04 عن الخدمة». Also BackInServiceButton
// logic: useBackInService() (row menu / detail ⋯ on a vehicle in maintenance; not drawn).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
import { Plate } from '@/components/nabdi/plate'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { hijriShort, time12 } from './format'
import { LtrCodes } from './ltr-codes'

const REASONS = ['maintenance', 'accident', 'other']

function OosForm({ vehicle, today, onClose }) {
  const t = useTranslations('homeCare.outOfService')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const uid = React.useId()
  const mobile = useResponsiveDialogIsMobile()
  const { run, check, pending } = useModuleAction('homeCare')
  const [until, setUntil] = React.useState(null)
  const [reason, setReason] = React.useState('maintenance')
  const [mode, setMode] = React.useState('move')
  const [err, setErr] = React.useState(null)
  const code = vehicle.code

  // Preview of today's visits and where they'd go (nothing written). `until` doesn't change the moves.
  const [preview, setPreview] = React.useState(null)
  React.useEffect(() => {
    let alive = true
    check('out-of-service', { code, until: today, reason: 'maintenance', todayVisits: 'move', check: true })
      .then((r) => alive && setPreview(r))
      .catch(() => alive && setPreview({ visits: [], moves: [], unplaced: [] }))
    return () => {
      alive = false
    }
  }, [code, today, check])

  const visits = preview?.visits ?? []
  const moves = preview?.moves ?? []
  const unplaced = (preview?.unplaced ?? []).map((id) => visits.find((v) => v.visitId === id)).filter(Boolean)
  // Nothing can take them → «خلّها عليها» is the only choice (the move row is disabled).
  const modeNow = preview && !moves.length ? 'keep' : mode
  const movesText = moves.map((m) => `${pick(m.patient?.name, locale)} ${time12(m.time, locale)} → ${m.to}`).join(' · ')

  const submit = async () => {
    if (!until) {
      setErr(t('untilRequired'))
      return
    }
    const res = await run(
      'out-of-service',
      { code, until, reason, todayVisits: visits.length ? modeNow : 'keep' },
      {
        success: (r) => {
          const n = r.moved?.length ?? 0
          const to = r.to ?? [...new Set((r.moved ?? []).map((m) => m.to))].join('، ')
          return [
            th('toasts.vehicleOutOfService', { code }),
            n ? th('toasts.vehicleOutOfServiceDesc', { date: hijriShort(until, locale), n, to }) : th('toasts.vehicleOutOfServiceKeptDesc', { date: hijriShort(until, locale) }),
          ]
        },
      },
    )
    if (res) onClose()
  }

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          <LtrCodes text={t('title', { code })} />
        </ResponsiveDialogTitle>
        <ResponsiveDialogDescription className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span>{th(`vehicle.type.${vehicle.type}`)}</span>
          <span aria-hidden="true">·</span>
          {vehicle.plate && <Plate size="sm" number={vehicle.plate.number} letters={vehicle.plate.letters} lettersLatin={vehicle.plate.latin} className="h-6" />}
          <span aria-hidden="true">·</span>
          <span>{preview ? t('visits', { n: visits.length }) : '…'}</span>
        </ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4">
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <Field data-tour="oos-until" data-invalid={err ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-until`}>{t('until')}</FieldLabel>
            <DateField
              id={`${uid}-until`}
              size={mobile ? 'xl' : 'default'}
              value={until}
              onChange={(v) => {
                setUntil(v)
                setErr(null)
              }}
              minDate={today}
              today={today}
              invalid={Boolean(err)}
              aria-label={t('until')}
            />
            {err && (
              <span role="alert" className="type-caption text-destructive">
                {err}
              </span>
            )}
          </Field>
          <Field data-tour="oos-reason">
            <FieldLabel htmlFor={`${uid}-reason`}>{t('reason')}</FieldLabel>
            <ResponsiveSelect
              id={`${uid}-reason`}
              title={t('reason')}
              aria-label={t('reason')}
              size={mobile ? 'xl' : 'default'}
              value={reason}
              onValueChange={setReason}
              options={REASONS.map((r) => ({ value: r, label: th(`vehicle.oosReason.${r}`) }))}
            />
          </Field>
        </div>
        {visits.length > 0 && (
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 type-label-sm text-foreground">{t('today')}</legend>
            <RadioGroup value={modeNow} onValueChange={setMode} className="gap-3">
              <ChoiceRow
                control="radio"
                value="move"
                disabled={!moves.length}
                label={t('move')}
                description={
                  moves.length ? (
                    <>
                      <LtrCodes text={movesText} />
                      {unplaced.length > 0 && (
                        <span className="block">{t('unplaced', { names: unplaced.map((v) => pick(v.patient?.name, locale)).join('، ') })}</span>
                      )}
                    </>
                  ) : (
                    t('moveNone')
                  )
                }
                className="min-h-0"
              />
              <ChoiceRow control="radio" value="keep" label={t('keep')} description={t('keepHint')} className="min-h-0" />
            </RadioGroup>
          </fieldset>
        )}
        <Alert>
          <AlertDescription className="text-foreground">{t('note')}</AlertDescription>
        </Alert>
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild>
          <Button variant="outline" disabled={pending}>
            {t('back')}
          </Button>
        </ResponsiveDialogClose>
        <Button data-tour="oos-submit" variant="destructive" onClick={submit} disabled={pending || !preview} loading={pending}>
          {t('submit')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/** vehicle: { code, type, plate } · today: ISO demo date. */
export function OutOfServiceDialog({ open, onOpenChange, vehicle, today }) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && vehicle && <OosForm key={vehicle.code} vehicle={vehicle} today={today} onClose={() => onOpenChange?.(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** «رجّعها للخدمة» (not drawn): back-in-service, no confirm. */
export function useBackInService() {
  const th = useTranslations('homeCare')
  const { run, pending } = useModuleAction('homeCare')
  const back = React.useCallback((code) => run('back-in-service', { code }, { success: [th('toasts.vehicleBackInService', { code }), th('toasts.vehicleBackInServiceDesc')] }), [run, th])
  return { back, pending }
}
