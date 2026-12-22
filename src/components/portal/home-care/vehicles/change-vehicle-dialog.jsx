'use client'

// v1.2 Dialog «غيّر المركبة» (B 2079:19237 / EN 2083:19609; toast 2079:19320 / 2083:19714). Shared: Visits row menu,
// visit detail vehicle card, coverage popover, vehicle detail note.
// Opens → POST change-vehicle { id, check: true } → candidates. Head: «{visitId} · {patient} · {service} · {time}»;
// Info for the picked vehicle «HC-01 فيها عدة المحلول وتوصل 2:25 م، ومنى بتسوي الزيارة بدال تركي.»; Radio group
// «تقدر تغطيها» (first one picked) + disabled «ما تقدر تغطيها» rows with their reason; the messaging note (ETA kept →
// «وقت عبير ما تغيّر، فما بنرسل لها شي.»; changed → SMS + WhatsApp line, not drawn); «إلغاء» + «انقلها».
// Run → { id, vehicleCode } → toast «نقلنا الزيارة إلى HC-01» + «NB-HV-4826 · عبير القرني · مع منى القحطاني»,
// router.refresh(). Never patient contacts. Tour anchors: change-vehicle-option (first can-cover Radio),
// change-vehicle-submit.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { RadioGroup } from '@/components/ui/radio-group'
import { Skeleton } from '@/components/ui/skeleton'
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
import { crewLabel, firstName, hijriShort, kitText, time12 } from './format'
import { LtrCodes } from './ltr-codes'

/** Loads the candidates each time the dialog opens. → null (loading) | { candidates, current } | { error }. */
function useCandidates(id, open) {
  const { check } = useModuleAction('homeCare')
  const [state, setState] = React.useState({ key: null, data: null })
  const [round, setRound] = React.useState(0)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setRound((n) => n + 1)
  }
  const key = `${id}|${round}`
  React.useEffect(() => {
    if (!open || !id) return
    let alive = true
    check('change-vehicle', { id, check: true })
      .then((res) => alive && setState({ key, data: res }))
      .catch((e) => alive && setState({ key, data: { error: e.code ?? 'server' } }))
    return () => {
      alive = false
    }
  }, [id, open, key, check])
  return state.key === key ? state.data : null
}

/**
 * open / onOpenChange. visit: { id, time, patient, serviceName, serviceKey, coverage? } (a Visits row, visit detail or
 * vehicle route row). onDone(res) after the move.
 */
export function ChangeVehicleDialog({ open, onOpenChange, visit, onDone }) {
  const t = useTranslations('homeCare.changeVehicle')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const id = visit?.id ?? visit?.visitId ?? null
  const data = useCandidates(id, open)
  const { run, pending, errorText } = useModuleAction('homeCare')
  const [picked, setPicked] = React.useState(null)
  const candidates = data?.candidates ?? []
  const can = candidates.filter((c) => c.ok)
  const cannot = candidates.filter((c) => !c.ok)
  const value = picked && can.some((c) => c.code === picked) ? picked : (can[0]?.code ?? '')
  const sel = can.find((c) => c.code === value) ?? null
  const cov = visit?.coverage ?? null
  const kit = kitText(cov?.kit, locale)
  const patientSex = visit?.patient?.sex ?? 'f'
  const current = data?.current?.practitioner ?? null
  const doer = sel ? (sel.crew.find((p) => p.id === sel.practitionerId) ?? null) : null
  const changesPrac = Boolean(doer && current && doer.id !== current.id)
  const pair = (a, b) => t('crewPair', { a, b })
  const svcNo = visit?.serviceKey && th.has(`coverageInfo.serviceShortNo.${visit.serviceKey}`) ? th(`coverageInfo.serviceShortNo.${visit.serviceKey}`) : pick(visit?.serviceName, locale)

  const reasonOf = (c) => {
    if (c.reason === 'current') {
      if (cov?.state === 'missing' && cov.missing === 'kit') {
        return cov.report ? t('reason.currentKit', { kit, name: firstName(cov.report.by?.name, locale), time: time12(cov.report.time, locale) }) : t('reason.currentKitPlain', { kit })
      }
      if (cov?.state === 'late') return t('reason.currentLate', { n: cov.lateMin })
      return t('reason.current')
    }
    if (c.reason === 'maintenance') return t('reason.maintenance', { date: hijriShort(c.outOfService?.until, locale) })
    // Kit + crew together when both fail (Figma: «ما فيها عدة المحلول، وطاقمها علاج طبيعي»); service alone otherwise.
    const ch = c.coverage?.checks
    if (ch && c.crew?.length && (ch.kit === false || ch.crew === false)) {
      const fields = [...new Set(c.crew.map((p) => p.profession).filter((p) => p && t.has(`reason.field.${p}`)))]
      const crewText = fields.length === 1 ? t('reason.crewField', { field: t(`reason.field.${fields[0]}`) }) : t('reason.crew')
      const k = kitText(c.kit, locale) || kit
      if (ch.kit === false && ch.crew === false) return t('reason.pair', { a: t('reason.kit', { kit: k }), b: crewText })
      if (ch.kit === false) return t('reason.kit', { kit: k })
      return crewText
    }
    if (c.reason === 'service') return t('reason.service', { service: svcNo })
    if (c.reason === 'kit') return t('reason.kit', { kit: kitText(c.kit, locale) || kit })
    if (c.reason === 'crew') return t('reason.crew')
    return t('reason.off')
  }
  const titleOf = (c, isCurrent) => {
    const parts = [t('rowTitle', { code: c.code, type: isCurrent ? t('current') : th(`vehicle.type.${c.type}`) })]
    const crew = crewLabel(c.crew, locale, pair)
    if (crew) parts.push(crew)
    return <LtrCodes text={parts.join(' · ')} />
  }
  const metaOf = (c) => {
    const p = c.crew.find((x) => x.id === c.practitionerId)
    const vals = { kit: kitText(c.kit, locale) || kit, name: firstName(p?.name, locale), sex: p?.sex ?? 'm', eta: time12(c.coverage?.eta, locale), n: c.coverage?.lateMin ?? 0 }
    return c.coverage?.state === 'late' ? t('canMetaLate', vals) : t('canMeta', vals)
  }

  const submit = async () => {
    if (!sel) return
    const res = await run(
      'change-vehicle',
      { id, vehicleCode: sel.code },
      {
        success: (r) => [
          th('toasts.vehicleChanged', { code: r.vehicleCode ?? sel.code }),
          th('toasts.vehicleChangedDesc', { visitId: id, patient: pick(r.patient?.name ?? visit?.patient?.name, locale), practitioner: pick(r.practitioner?.name, locale) }),
        ],
      },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  // Same as the server: told only when the arrival time changes (no vehicle before → always told).
  const etaNow = data && 'etaBefore' in data ? data.etaBefore : cov?.eta
  const sameEta = sel && etaNow && sel.coverage?.eta === etaNow
  const desc = visit ? t('desc', { visitId: id, patient: pick(visit.patient?.name, locale), service: pick(visit.serviceName, locale), time: time12(visit.time, locale) }) : ''

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <LtrCodes text={desc} />
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          {!data ? (
            <div className="flex flex-col gap-3" aria-busy="true">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : data.error ? (
            <Alert variant="destructive" live>
              <AlertDescription>{errorText(data.error) || t('loadError')}</AlertDescription>
            </Alert>
          ) : (
            <>
              {sel && (
                <Alert variant="info">
                  <AlertDescription className="type-label-sm">
                    <LtrCodes
                      text={
                        changesPrac
                          ? t('fixInfo', { code: sel.code, kit, eta: time12(sel.coverage?.eta, locale), name: firstName(doer.name, locale), sex: doer.sex ?? 'm', old: firstName(current.name, locale) })
                          : t('fixInfoSame', { code: sel.code, kit, eta: time12(sel.coverage?.eta, locale) })
                      }
                    />
                  </AlertDescription>
                </Alert>
              )}
              <RadioGroup value={value} onValueChange={setPicked} aria-label={t('title')} className="gap-4">
                <div className="flex flex-col gap-3">
                  <div className="type-label-sm text-foreground">{t('canCover')}</div>
                  {can.length === 0 && <p className="type-body-sm text-muted-foreground">{t('noneCan')}</p>}
                  {can.map((c, i) => (
                    <ChoiceRow
                      key={c.code}
                      control="radio"
                      value={c.code}
                      label={titleOf(c, false)}
                      description={metaOf(c)}
                      controlProps={i === 0 ? { 'data-tour': 'change-vehicle-option' } : undefined}
                      className="min-h-0"
                    />
                  ))}
                </div>
                {cannot.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <div className="type-label-sm text-foreground">{t('cantCover')}</div>
                    {cannot.map((c) => (
                      <ChoiceRow key={c.code} control="radio" value={c.code} disabled label={titleOf(c, c.reason === 'current')} description={reasonOf(c)} className="min-h-0" />
                    ))}
                  </div>
                )}
              </RadioGroup>
              {sel && (
                <Alert>
                  <AlertDescription className="text-foreground">
                    {sameEta
                      ? t('noteSame', { patient: firstName(visit?.patient?.name, locale), sex: patientSex })
                      : t('noteChanged', { patient: firstName(visit?.patient?.name, locale), sex: patientSex, eta: time12(sel.coverage?.eta, locale) })}
                    {changesPrac && <> {t('notePractitioner', { name: firstName(doer.name, locale), sex: doer.sex ?? 'm' })}</>}
                  </AlertDescription>
                </Alert>
              )}
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="change-vehicle-submit" onClick={submit} disabled={pending || !sel} loading={pending}>
            {t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
