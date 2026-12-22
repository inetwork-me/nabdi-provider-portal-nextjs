'use client'

// Dialog · Assign (AR 2031:4365 / EN 2037:17300, 512 wide; map §3, rules §7.1). Opened by «اختر ممارس» on an awaiting
// visit. Header: «وزّع الزيارة» + «patient · service · time · district». Body: Info Alert with the suggestion, the
// practitioners as Radio Choice Rows (eligible first, ranked; ineligible ones disabled at 50 % with their reason, e.g.
// «إجازة اليوم»), then the Default Alert «نبلغ المريضة …». Footer «إلغاء» + «وزّعها» → POST assign → toast assigned.
// Candidates come with the dispatch read (homeCareToday().awaiting[].candidates), so they are fresh after every refresh.
// v1.2 (brief §7.7; roles with vehicles): the suggestion names the vehicle («نقترح منى القحطاني ومركبتها HC-01…»),
// option metas end «· HC-0x», and a «المركبة» Select («HC-01 · سيارة مجهزة · مع منى») sits under the practitioners
// with a live coverage line (badge + «فيها عدة التمريض · توصل 10:55 ص»). The list comes from POST assign
// { check: true, practitionerId } → vehicles[] + defaultVehicle, re-read whenever the practitioner changes; the Select
// resets to that practitioner's vehicle. Vehicles that can't cover it stay listed, disabled. Submit sends vehicleCode.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Alert, AlertTitle } from '@/components/ui/alert'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { useModuleAction } from '@/hooks/use-module-action'
import { usePageContext } from '@/components/portal/pages/page-context'
import { access } from '@/lib/domain/roles'
import { CoverageBadge } from '@/components/portal/home-care/vehicles/coverage-badge'
import { firstName, km1, ltr, useHomeCareFormat } from './format'

/** Live vehicle options for (visit, practitioner): POST assign check → { status, list, defaultVehicle, for } (for ≠ the
 * practitioner asked = still loading). */
function useAssignVehicles(row, practitionerId, enabled) {
  const { check } = useModuleAction('homeCare')
  const [state, setState] = React.useState({ status: 'idle', list: [], defaultVehicle: null, for: null })
  React.useEffect(() => {
    if (!enabled || !row || !practitionerId) return
    let live = true
    check('assign', { id: row.id, check: true, practitionerId })
      .then((res) => live && setState({ status: 'ready', list: res.vehicles ?? [], defaultVehicle: res.defaultVehicle ?? null, for: practitionerId }))
      .catch(() => live && setState({ status: 'error', list: [], defaultVehicle: null, for: practitionerId }))
    return () => {
      live = false
    }
  }, [enabled, row, practitionerId, check])
  return state
}

/** Toast copy of an assignment (shared with the awaiting card's «عيّنها»). */
export function assignedToast(t, f, row, practitioner) {
  return [t('toasts.assigned'), t('toasts.assignedDesc', { patient: f.name(row.patient?.name), practitioner: f.name(practitioner?.name), time: f.time(row.time) })]
}

/** row: the awaiting visit (kept by the provider while the dialog animates out); remount per row (key) resets the pick. */
export function AssignDialog({ row, open, onClose }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.assign')
  const f = useHomeCareFormat()
  const { run, pending } = useModuleAction('homeCare')
  const [picked, setPicked] = React.useState(row?.suggestion?.practitionerId ?? row?.candidates?.find((c) => c.ok)?.practitionerId ?? '')
  const { role } = usePageContext()
  const withVehicles = role === undefined || access(role, 'vehicle-kit-check') === 'full'
  const veh = useAssignVehicles(row, picked, open && withVehicles)
  // The picked vehicle: the user's choice for this practitioner, else their vehicle today (if it can cover), else the first that can.
  const [vehChoice, setVehChoice] = React.useState({ for: null, code: null })
  const vehOk = veh.list.filter((v) => v.ok)
  const vehicleCode =
    vehChoice.for === picked && vehChoice.code
      ? vehChoice.code
      : veh.for === picked
        ? (vehOk.find((v) => v.code === veh.defaultVehicle)?.code ?? vehOk[0]?.code ?? null)
        : null
  const vehicleRow = veh.list.find((v) => v.code === vehicleCode) ?? null
  if (!row) return null

  const sex = row.patient?.sex ?? 'm'
  const suggestion = row.suggestion
  const desc = [f.name(row.patient?.name), f.service(row), f.time(row.time), f.name(row.district?.name)].filter(Boolean).join(' · ')

  const submit = async () => {
    const c = row.candidates.find((x) => x.practitionerId === picked)
    if (!c?.ok) return
    const body = withVehicles && vehicleCode ? { id: row.id, practitionerId: picked, vehicleCode } : { id: row.id, practitionerId: picked }
    const res = await run('assign', body, { success: () => assignedToast(t, f, row, c.practitioner) })
    if (res) onClose()
  }

  const meta = (c) => {
    // S7: on a live visit now → «مشغول لين 11:25 ص» (server busyWith.freeAt).
    if (!c.ok && c.busyWith) return t('reason.busyUntil', { sex: c.practitioner?.sex ?? 'm', time: f.time(c.busyWith.freeAt) })
    if (!c.ok) return t(`reason.${c.reason}`, { sex: c.practitioner?.sex ?? 'm' })
    const parts = [td('meta', { km: km1(c.km), count: String(c.load.count), limit: String(c.load.limit) })]
    if (c.practitionerId === suggestion?.practitionerId) parts.push(td('closest'))
    if (withVehicles && c.vehicle?.code) parts.push(ltr(c.vehicle.code))
    return parts.join(' · ')
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{desc}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          {suggestion ? (
            <Alert variant="info">
              <AlertTitle>
                {withVehicles && suggestion.vehicle?.code
                  ? td('suggestVehicle', { name: f.name(suggestion.practitioner?.name), code: ltr(suggestion.vehicle.code), sex, psex: suggestion.practitioner?.sex ?? 'm', time: f.time(suggestion.freeFrom) })
                  : td('suggest', { name: f.name(suggestion.practitioner?.name), sex, psex: suggestion.practitioner?.sex ?? 'm', time: f.time(suggestion.freeFrom) })}
              </AlertTitle>
            </Alert>
          ) : (
            <Alert variant="warning">
              <AlertTitle>{td('noSuggestion')}</AlertTitle>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <span id={`assign-${row.id}-label`} className="type-label-sm text-foreground">
              {td('choose')}
            </span>
            <RadioGroup aria-labelledby={`assign-${row.id}-label`} value={picked} onValueChange={setPicked} className="gap-1">
              {/* Practitioners who don't offer the service are left out (Figma lists only those who could take it). */}
              {row.candidates.filter((c) => c.reason !== 'service').map((c) => (
                <ChoiceRow
                  key={c.practitionerId}
                  control="radio"
                  value={c.practitionerId}
                  disabled={!c.ok}
                  label={`${f.name(c.practitioner?.name)} · ${f.profession(c.practitioner)}`}
                  description={meta(c)}
                  className="max-lg:min-h-11"
                />
              ))}
            </RadioGroup>
          </div>
          {withVehicles && picked && (
            <div data-tour="assign-vehicle" className="flex flex-col gap-1.5">
              <span id={`assign-${row.id}-vehicle`} className="type-label-sm text-foreground">
                {td('vehicle')}
              </span>
              {veh.for !== picked && veh.status !== 'error' ? (
                <Skeleton className="h-9 w-full rounded-md" aria-label={td('vehicleLoading')} />
              ) : (
                <Select value={vehicleCode ?? ''} onValueChange={(code) => setVehChoice({ for: picked, code })} disabled={!vehOk.length}>
                  <SelectTrigger aria-labelledby={`assign-${row.id}-vehicle`} className="w-full">
                    <SelectValue placeholder={td('vehiclePick')} />
                  </SelectTrigger>
                  <SelectContent>
                    {veh.list.map((v) => (
                      <SelectItem key={v.code} value={v.code} disabled={!v.ok}>
                        {v.crew?.length
                          ? td('vehicleOption', { code: ltr(v.code), type: t(`vehicle.type.${v.type}`), crew: v.crew.map((p) => firstName(p.name, f.locale)).join(f.locale === 'ar' ? ' و' : ' & ') })
                          : td('vehicleOptionNoCrew', { code: ltr(v.code), type: t(`vehicle.type.${v.type}`) })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {vehicleRow?.coverage && (
                <div className="flex min-w-0 items-center gap-2" aria-live="polite">
                  <CoverageBadge coverage={{ ...vehicleRow.coverage, kit: vehicleRow.coverage.missing === 'kit' ? row.kit : (vehicleRow.coverage.kit ?? row.kit) }} />
                  {['covered', 'late'].includes(vehicleRow.coverage.state) && vehicleRow.coverage.eta && (
                    <span className="min-w-0 truncate type-label-sm text-muted-foreground">
                      {row.kit
                        ? td('coverageLine', { kit: f.name(row.kit.short ?? row.kit.name), eta: f.time(vehicleRow.coverage.eta) })
                        : td('coverageLate', { eta: f.time(vehicleRow.coverage.eta) })}
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
          <Alert>
            <AlertTitle>{td('notify', { sex })}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('actions.cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="assign-confirm" onClick={submit} loading={pending} disabled={!row.candidates.some((c) => c.ok && c.practitionerId === picked) || (withVehicles && Boolean(picked) && veh.for !== picked)}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
