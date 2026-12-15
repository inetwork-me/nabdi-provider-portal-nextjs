'use client'

// Visit overlays (builder B, Wave 4; map §3) shared by the Visit detail page and builder A's Visits row menu.
// Every overlay takes the visit (visitRow or visitDetail().visit: id, serviceKey, status, patient{ name, sex, channels },
// practitioner{ name, sex, profession }) + open / onOpenChange + onDone(result).
//   SubstituteDialog        «بدّل الممارس» (2031:4636 / EN 2037:17443): substitute + reason Selects, expected arrival,
//                           approval note, channels from the patient's profile (no Printed, never app-only). The visit
//                           stays with the original practitioner until the patient agrees (substitute-request).
//   CancelVisitAlert        «تلغي زيارة …؟» (2031:4975 / EN 2037:17625): destructive AlertDialog (cancel-visit).
//   SendTrackingLinkDialog  channel picker for «أرسل رابط التتبع» outside the detail page (send-tracking-link).
//   MessageDialog           «راسل نواف» (2035:5679 / EN 2037:18530): to the practitioner app (message).
//   useSendTrackingLink()   → send(visit): one click, every available profile channel (row menu, map §7.5).
//   useCallPractitioner()   → call(visit): masked bridge call, toast only (call).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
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
import { Field, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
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
} from '@/components/nabdi/responsive-dialog'
import { time12 } from '@/components/portal/home-care/shared'
import { availableKeys, useChannelList, useChannelRows, useNames } from './format'

const sexOf = (x) => x?.sex ?? 'm'

/** Channel checkboxes (Choice Row + Checkbox); unavailable rows disabled with their reason as the description. */
function ChannelChoices({ legend, patient, value, onChange, tour }) {
  const rows = useChannelRows(patient)
  return (
    <FieldSet data-tour={tour} className="gap-0">
      <FieldLegend variant="label" className="mb-2">
        {legend}
      </FieldLegend>
      {rows.map((r) => (
        <ChoiceRow
          key={r.key}
          label={r.label}
          description={r.disabledReason ?? r.detail}
          disabled={Boolean(r.disabledReason)}
          checked={!r.disabledReason && value.includes(r.key)}
          onCheckedChange={(on) => onChange(on === true ? [...value.filter((k) => k !== r.key), r.key] : value.filter((k) => k !== r.key))}
          className="max-lg:min-h-11"
        />
      ))}
    </FieldSet>
  )
}

/** Reset local state each time `open` turns on (keyed by the visit). */
function useOnOpen(open, key, reset) {
  const [last, setLast] = React.useState(null)
  const k = open ? key : null
  if (k !== last) {
    setLast(k)
    if (k) reset()
  }
}

/* ---------------- Substitute ---------------- */

export function SubstituteDialog({ visit, open, onOpenChange, onDone }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.substitute')
  const locale = useLocale()
  const n = useNames()
  const id = React.useId()
  const { run, pending } = useModuleAction('homeCare')
  const [data, setData] = React.useState(null) // { candidates, reasons } | { error }
  const [pracId, setPracId] = React.useState(undefined)
  const [reason, setReason] = React.useState(undefined)
  const [channels, setChannels] = React.useState([])
  const [err, setErr] = React.useState(null)

  useOnOpen(open, visit?.id, () => {
    setData(null)
    setPracId(undefined)
    setReason(visit?.lateMin > 0 ? 'late' : undefined)
    setChannels(availableKeys(visit?.patient))
    setErr(null)
  })

  React.useEffect(() => {
    if (!open || !visit?.id) return
    let alive = true
    fetch(`/${locale}/home-care/visits/${encodeURIComponent(visit.id)}/substitute`, { headers: { accept: 'application/json' } })
      .then((r) => r.json())
      .then((res) => {
        if (!alive) return
        if (!res?.ok)
          return setData({
            error: res?.error ?? 'server',
            candidates: [],
            reasons: [],
          })
        setData(res)
        setPracId((cur) => cur ?? res.candidates.find((c) => c.ok)?.practitionerId)
      })
      .catch(() => alive && setData({ error: 'network', candidates: [], reasons: [] }))
    return () => {
      alive = false
    }
  }, [open, visit?.id, locale])

  if (!visit) return null
  const patientSex = sexOf(visit.patient)
  const cur = visit.practitioner
  const candidates = data?.candidates ?? []
  const picked = candidates.find((c) => c.practitionerId === pracId)
  const role = (p) => t(`profession.${p.profession}`, { sex: sexOf(p) })
  const options = candidates.map((c) => ({
    value: c.practitionerId,
    disabled: !c.ok,
    label: c.ok
      ? td('option', {
          name: n.full(c.practitioner?.name),
          role: role(c.practitioner ?? {}),
        })
      : `${td('option', { name: n.full(c.practitioner?.name), role: role(c.practitioner ?? {}) })} · ${
          c.busyWith
            ? t('reason.busyUntil', { sex: sexOf(c.practitioner), time: time12(c.busyWith.freeAt, locale) })
            : t(`reason.${c.reason}`, { sex: sexOf(c.practitioner) })
        }`,
  }))
  const reasons = data?.reasons?.length ? data.reasons : ['late', 'emergency', 'load']
  const loading = open && !data
  const noneOk = data && !data.error && !candidates.some((c) => c.ok)

  const submit = async () => {
    if (!pracId) return setErr('prac')
    if (!reason) return setErr('reason')
    const res = await run(
      'substitute-request',
      { id: visit.id, practitionerId: pracId, reason, channels },
      {
        success: [t('toasts.substitute'), t('toasts.substituteDesc', { sex: patientSex })],
        tone: 'info',
      },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <bdi dir="ltr">{visit.id}</bdi> · {visit.serviceKey ? t(`services.${visit.serviceKey}`) : pick(visit.serviceName, locale)}
            {cur ? ` · ${n.full(cur.name)}` : ''}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field data-tour="substitute-practitioner" className="min-w-0" data-invalid={err === 'prac' ? true : undefined}>
              <FieldLabel htmlFor={`${id}-prac`}>{td('substitute')}</FieldLabel>
              {loading ? (
                <Skeleton className="h-9 w-full rounded-md" aria-label={td('loading')} />
              ) : (
                <ResponsiveSelect
                  id={`${id}-prac`}
                  title={td('substitute')}
                  aria-label={td('substitute')}
                  placeholder={td('substitutePlaceholder')}
                  value={pracId}
                  onValueChange={(v) => {
                    setPracId(v)
                    setErr(null)
                  }}
                  options={options}
                  invalid={err === 'prac'}
                  disabled={noneOk || Boolean(data?.error)}
                />
              )}
            </Field>
            <Field data-tour="substitute-reason" className="min-w-0" data-invalid={err === 'reason' ? true : undefined}>
              <FieldLabel htmlFor={`${id}-reason`}>{td('reason')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-reason`}
                title={td('reason')}
                aria-label={td('reason')}
                placeholder={td('reasonPlaceholder')}
                value={reason}
                onValueChange={(v) => {
                  setReason(v)
                  setErr(null)
                }}
                options={reasons.map((r) => ({
                  value: r,
                  label: t(`substituteReason.${r}`),
                }))}
                invalid={err === 'reason'}
              />
            </Field>
          </div>
          {err && (
            <span role="alert" className="type-caption text-destructive">
              {err === 'prac' ? td('chooseSubstitute') : t('errors.reasonRequired')}
            </span>
          )}
          {noneOk && (
            <Alert variant="default">
              <AlertTitle>{td('none')}</AlertTitle>
            </Alert>
          )}
          <div className="flex items-center justify-between gap-4" aria-live="polite">
            <span className="type-body-sm text-muted-foreground">{td('eta')}</span>
            <span className="type-label-sm text-foreground tabular-nums">
              {picked?.eta?.etaAt ? <bdi dir="ltr">{time12(picked.eta.etaAt, locale)}</bdi> : '—'}
            </span>
          </div>
          <Alert variant="warning">
            <AlertTitle>
              {td('approval', {
                sex: patientSex,
                name: cur ? n.first(cur.name) : '',
              })}
            </AlertTitle>
          </Alert>
          <ChannelChoices tour="substitute-channels" legend={td('channels', { sex: patientSex })} patient={visit.patient} value={channels} onChange={setChannels} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="substitute-send" onClick={submit} disabled={pending || loading || noneOk || !channels.length} loading={pending}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Cancel visit ---------------- */

export function CancelVisitAlert({ visit, open, onOpenChange, onDone }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.cancelVisit')
  const n = useNames()
  const { run, pending } = useModuleAction('homeCare')
  if (!visit) return null
  const sex = sexOf(visit.patient)
  const prac = visit.practitioner
  const confirm = async (e) => {
    e.preventDefault()
    const res = await run(
      'cancel-visit',
      { id: visit.id },
      {
        success: [t('toasts.cancelled'), t('toasts.cancelledDesc', { id: visit.id, sex })],
      },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <AlertDialogContent size="md" tone="destructive">
        <AlertDialogHeader>
          <AlertDialogTitle>{td('title', { id: visit.id })}</AlertDialogTitle>
          <AlertDialogDescription>
            {td('desc', {
              sex,
              hasPrac: prac ? 'yes' : 'no',
              name: prac ? n.first(prac.name) : '',
              prac: sexOf(prac),
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{td('back')}</AlertDialogCancel>
          <AlertDialogAction onClick={confirm} disabled={pending}>
            {td('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/* ---------------- Tracking link ---------------- */

/** One-click send on every available profile channel (Visits row menu «أرسل رابط التتبع», map §7.5). */
export function useSendTrackingLink() {
  const t = useTranslations('homeCare')
  const list = useChannelList()
  const { run, pending } = useModuleAction('homeCare')
  const send = React.useCallback(
    (visit, channels) =>
      run('send-tracking-link', channels ? { id: visit.id, channels } : { id: visit.id }, {
        success: (res) => [t('toasts.link'), list(res.sent)],
      }),
    [run, t, list],
  )
  return { send, pending }
}

export function SendTrackingLinkDialog({ visit, open, onOpenChange, onDone }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.trackingLink')
  const n = useNames()
  const { send, pending } = useSendTrackingLink()
  const [channels, setChannels] = React.useState([])
  useOnOpen(open, visit?.id, () => setChannels(availableKeys(visit?.patient)))
  if (!visit) return null
  const sex = sexOf(visit.patient)
  const submit = async () => {
    const res = await send(visit, channels)
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            <bdi dir="ltr">{visit.id}</bdi> · {n.full(visit.patient?.name)}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <ChannelChoices legend={t('detail.send.desc', { sex })} patient={visit.patient} value={channels} onChange={setChannels} />
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button onClick={submit} disabled={pending || !channels.length} loading={pending}>
            {t('detail.send.submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/* ---------------- Message + call (the visit's practitioner) ---------------- */

export function MessageDialog({ visit, open, onOpenChange, onDone }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.message')
  const n = useNames()
  const id = React.useId()
  const { run, pending } = useModuleAction('homeCare')
  const prac = visit?.practitioner
  const [text, setText] = React.useState('')
  const [err, setErr] = React.useState(false)
  useOnOpen(open, visit?.id, () => {
    setText(td('template', { sex: sexOf(prac), patient: sexOf(visit?.patient) }))
    setErr(false)
  })
  if (!visit || !prac) return null
  const submit = async () => {
    const v = text.trim()
    if (!v) return setErr(true)
    const res = await run(
      'message',
      { id: visit.id, text: v.slice(0, 500) },
      { success: [t('toasts.msg'), n.full(prac.name)], refresh: false },
    )
    if (res) {
      onOpenChange?.(false)
      onDone?.(res)
    }
  }
  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent size="sm">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title', { name: n.first(prac.name) })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{td('desc', { sex: sexOf(prac) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-invalid={err ? true : undefined}>
            <FieldLabel htmlFor={`${id}-text`}>{td('field')}</FieldLabel>
            <Textarea
              id={`${id}-text`}
              value={text}
              maxLength={500}
              onChange={(e) => {
                setText(e.target.value)
                setErr(false)
              }}
              aria-invalid={err ? true : undefined}
              aria-describedby={err ? `${id}-err` : undefined}
              className="h-24"
            />
            {err && (
              <span id={`${id}-err`} role="alert" className="type-caption text-destructive">
                {td('empty')}
              </span>
            )}
          </Field>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button onClick={submit} disabled={pending} loading={pending}>
            {td('send')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/** Masked bridge call: no number is shown, the toast says we connect the user (outbox bridge-call). */
export function useCallPractitioner() {
  const t = useTranslations('homeCare')
  const n = useNames()
  const { run, pending } = useModuleAction('homeCare')
  const call = React.useCallback(
    (visit) =>
      run(
        'call',
        { id: visit.id },
        {
          success: [t('toasts.call'), t('toasts.callDesc', { name: n.first(visit.practitioner?.name) })],
          tone: 'info',
          refresh: false,
        },
      ),
    [run, t, n],
  )
  return { call, pending }
}
