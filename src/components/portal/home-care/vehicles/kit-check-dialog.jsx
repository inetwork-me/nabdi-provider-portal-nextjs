'use client'

// v1.2 Dialog «فحص عدة HC-01» (B 2066:12840 / EN 2073:22449) + flagged state (2066:12981 / 2073:22532).
// Desc «سيارة مجهزة · منى القحطاني · الأحد 4 رجب»; «علّم على اللي موجود» + one Checkbox row per kit (name + contents;
// the sample kit + cooler pair = one row, D6); «آخر فحص» row; the neutral hint; «فيه شي ناقص» (Outline) +
// «الشنطة كاملة» (Default) → kit-check { result: 'ok' } → toast «انحفظ فحص العدة».
// Flagged (any row unticked, or «فيه شي ناقص» pressed): the unticked rows read «ناقصة», Textarea «وش الناقص؟», Warning
// from kit-check { check: true } naming the visits that need the kit; «رجوع» (back to all ticked) + «بلّغ عن النقص» →
// kit-check { result: 'flag', items, note } → toast «وصلنا بلاغ النقص». A kit already flagged today opens unticked.
// Data: vehicleDetail (passed by the vehicle page, else fetched from /home-care/vehicles/sheet). Field users: own
// vehicle only (the server refuses others). Tour anchors: kit-check-list · kit-check-flag · kit-check-note ·
// kit-check-submit.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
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
  useResponsiveDialogIsMobile,
} from '@/components/nabdi/responsive-dialog'
import { firstName, hijriDay, kitText, time12 } from './format'
import { LtrCodes } from './ltr-codes'
import { useVehicleData } from './use-vehicle-data'

const initialTicks = (kits = []) => Object.fromEntries(kits.map((k) => [k.id, k.state !== 'missing']))

/** Who the dialog names: the crew member who drives, else the first one working. */
const crewName = (crew = []) => (crew.find((c) => c.drives) ?? crew.find((c) => !c.onLeave) ?? null)

function KitForm({ detail, today, onClose }) {
  const t = useTranslations('homeCare.kitCheck')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const uid = React.useId()
  const mobile = useResponsiveDialogIsMobile()
  const { run, check, pending } = useModuleAction('homeCare')
  const code = detail.vehicle.code
  const kits = detail.kits ?? []
  const [ticks, setTicks] = React.useState(() => initialTicks(kits))
  const [flagPressed, setFlagPressed] = React.useState(() => kits.some((k) => k.state === 'missing'))
  const [note, setNote] = React.useState('')
  const missingRows = kits.filter((k) => !ticks[k.id])
  const flagged = flagPressed || missingRows.length > 0
  const missingIds = missingRows.flatMap((k) => k.ids)
  const missingKey = missingIds.join(',')

  // The Warning: which of today's visits need the unticked kit(s) (kit-check check:true; nothing written).
  const [affected, setAffected] = React.useState({ key: '', list: [] })
  React.useEffect(() => {
    if (!missingKey) return
    let alive = true
    const items = Object.fromEntries(missingKey.split(',').map((k) => [k, 'missing']))
    check('kit-check', { code, result: 'flag', items, check: true })
      .then((r) => alive && setAffected({ key: missingKey, list: r.affected ?? [] }))
      .catch(() => alive && setAffected({ key: missingKey, list: [] }))
    return () => {
      alive = false
    }
  }, [missingKey, code, check])
  const visits = affected.key === missingKey ? affected.list : []

  const person = crewName(detail.crew)
  const day = hijriDay(today, locale)
  const type = th(`vehicle.type.${detail.vehicle.type}`)
  const firstKit = missingRows[0]?.kit
  // The kit each affected visit needs (not just the first one ticked off).
  const kitOfVisit = (x) => missingRows.find((k) => k.ids.includes(x.kitId))?.kit ?? firstKit
  const kitsOfVisits = (xs) => [...new Set(xs.map((x) => kitText(kitOfVisit(x), locale)).filter(Boolean))].join(locale === 'ar' ? '، ' : ', ')
  const last = detail.lastCheck

  const back = () => {
    setTicks(Object.fromEntries(kits.map((k) => [k.id, true])))
    setFlagPressed(false)
    setNote('')
  }
  const submitOk = async () => {
    const res = await run('kit-check', { code, result: 'ok' }, { success: (r) => [th('toasts.vehicleKitOk'), th('toasts.vehicleKitOkDesc', { code, time: time12(r.time, locale) })] })
    if (res) onClose()
  }
  const submitFlag = async () => {
    if (!missingIds.length) return
    const items = Object.fromEntries(kits.flatMap((k) => k.ids.map((id) => [id, ticks[k.id] ? 'ok' : 'missing'])))
    const res = await run(
      'kit-check',
      { code, result: 'flag', items, note: note.trim() || undefined },
      { success: (r) => [th('toasts.vehicleKitFlagged'), th('toasts.vehicleKitFlaggedDesc', { code, kit: kitText(firstKit, locale), n: r.flagged?.length ?? 0 })] },
    )
    if (res) onClose()
  }

  const warning =
    visits.length === 1
      ? t('flagged.warningOne', { patient: pick(visits[0].patient?.name, locale), time: time12(visits[0].time, locale), kit: kitText(kitOfVisit(visits[0]), locale) })
      : visits.length > 1
        ? t('flagged.warningMany', {
            n: visits.length,
            list: visits.map((v) => `${pick(v.patient?.name, locale)} ${time12(v.time, locale)}`).join('، '),
            kit: kitsOfVisits(visits),
          })
        : null

  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          <LtrCodes text={t('title', { code })} />
        </ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{person ? t('desc', { type, name: pick(person.name, locale), day }) : t('descNoCrew', { type, day })}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4">
        <fieldset data-tour="kit-check-list" className="flex flex-col gap-3">
          <legend className="mb-3 type-label-sm text-foreground">{t('legend')}</legend>
          {kits.map((k) => (
            <ChoiceRow
              key={k.id}
              id={`${uid}-${k.id}`}
              checked={Boolean(ticks[k.id])}
              onCheckedChange={(v) => setTicks((x) => ({ ...x, [k.id]: v === true }))}
              label={kitText(k.kit, locale, 'name')}
              description={!ticks[k.id] ? t('missingRow') : k.kit?.contents ? pick(k.kit.contents, locale) : undefined}
              className="min-h-0"
            />
          ))}
        </fieldset>
        {!flagged && (
          <div className="flex items-center justify-between gap-3 type-body-sm">
            <span className="text-muted-foreground">{t('lastCheck')}</span>
            <span className="type-label-sm text-foreground">{last ? t('lastToday', { time: time12(last.time, locale), name: firstName(last.by?.name, locale) }) : t('lastNone')}</span>
          </div>
        )}
        {flagged ? (
          <>
            <Field>
              <FieldLabel htmlFor={`${uid}-note`}>{t('flagged.note')}</FieldLabel>
              <Textarea
                id={`${uid}-note`}
                data-tour="kit-check-note"
                size={mobile ? 'xl' : 'default'}
                value={note}
                maxLength={300}
                placeholder={t('flagged.notePlaceholder')}
                onChange={(e) => setNote(e.target.value)}
              />
            </Field>
            {!missingIds.length && <p className="type-caption text-muted-foreground">{t('flagged.pickOne')}</p>}
            {warning && (
              <Alert variant="warning">
                <AlertDescription className="type-label-sm">{warning}</AlertDescription>
              </Alert>
            )}
          </>
        ) : (
          <Alert>
            <AlertDescription className="text-foreground">{t('hint')}</AlertDescription>
          </Alert>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        {flagged ? (
          <Button variant="outline" onClick={back} disabled={pending}>
            {t('flagged.back')}
          </Button>
        ) : (
          <Button variant="outline" data-tour="kit-check-flag" onClick={() => setFlagPressed(true)} disabled={pending}>
            {t('flag')}
          </Button>
        )}
        {flagged ? (
          <Button data-tour="kit-check-submit" onClick={submitFlag} disabled={pending || !missingIds.length} loading={pending}>
            {t('flagged.submit')}
          </Button>
        ) : (
          <Button data-tour="kit-check-submit" onClick={submitOk} disabled={pending} loading={pending}>
            {t('complete')}
          </Button>
        )}
      </ResponsiveDialogFooter>
    </>
  )
}

/** open / onOpenChange / code. detail + today: pass them when the page already has them (vehicle page). */
export function KitCheckDialog({ open, onOpenChange, code, detail: given, today: givenToday }) {
  const t = useTranslations('homeCare.kitCheck')
  const data = useVehicleData(code, open, given ? { detail: given, today: givenToday } : null)
  const detail = data?.detail
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        {!data ? (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>
                <LtrCodes text={t('title', { code })} />
              </ResponsiveDialogTitle>
              <ResponsiveDialogDescription className="sr-only">{t('legend')}</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody aria-busy="true" className="gap-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </ResponsiveDialogBody>
          </>
        ) : data.error || !detail ? (
          <>
            <ResponsiveDialogHeader>
              <ResponsiveDialogTitle>
                <LtrCodes text={t('title', { code })} />
              </ResponsiveDialogTitle>
              <ResponsiveDialogDescription className="sr-only">{t('loadError')}</ResponsiveDialogDescription>
            </ResponsiveDialogHeader>
            <ResponsiveDialogBody>
              <Alert variant="destructive" live>
                <AlertDescription>{t('loadError')}</AlertDescription>
              </Alert>
            </ResponsiveDialogBody>
            <ResponsiveDialogFooter>
              <ResponsiveDialogClose asChild>
                <Button variant="outline">{t('flagged.back')}</Button>
              </ResponsiveDialogClose>
            </ResponsiveDialogFooter>
          </>
        ) : (
          <KitForm key={`${detail.vehicle.code}|${detail.lastCheck?.at ?? ''}`} detail={detail} today={data.today} onClose={() => onOpenChange?.(false)} />
        )}
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
