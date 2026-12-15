'use client'

// Dialog · Assign (AR 2031:4365 / EN 2037:17300, 512 wide; map §3, rules §7.1). Opened by «اختر ممارس» on an awaiting
// visit. Header: «وزّع الزيارة» + «patient · service · time · district». Body: Info Alert with the suggestion, the
// practitioners as Radio Choice Rows (eligible first, ranked; ineligible ones disabled at 50 % with their reason, e.g.
// «إجازة اليوم»), then the Default Alert «نبلغ المريضة …». Footer «إلغاء» + «وزّعها» → POST assign → toast assigned.
// Candidates come with the dispatch read (homeCareToday().awaiting[].candidates), so they are fresh after every refresh.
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
import { useModuleAction } from '@/hooks/use-module-action'
import { km1, useHomeCareFormat } from './format'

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
  if (!row) return null

  const sex = row.patient?.sex ?? 'm'
  const suggestion = row.suggestion
  const desc = [f.name(row.patient?.name), f.service(row), f.time(row.time), f.name(row.district?.name)].filter(Boolean).join(' · ')

  const submit = async () => {
    const c = row.candidates.find((x) => x.practitionerId === picked)
    if (!c?.ok) return
    const res = await run('assign', { id: row.id, practitionerId: picked }, { success: () => assignedToast(t, f, row, c.practitioner) })
    if (res) onClose()
  }

  const meta = (c) => {
    // S7: on a live visit now → «مشغول لين 11:25 ص» (server busyWith.freeAt).
    if (!c.ok && c.busyWith) return t('reason.busyUntil', { sex: c.practitioner?.sex ?? 'm', time: f.time(c.busyWith.freeAt) })
    if (!c.ok) return t(`reason.${c.reason}`, { sex: c.practitioner?.sex ?? 'm' })
    const parts = [td('meta', { km: km1(c.km), count: String(c.load.count), limit: String(c.load.limit) })]
    if (c.practitionerId === suggestion?.practitionerId) parts.push(td('closest'))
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
                {td('suggest', { name: f.name(suggestion.practitioner?.name), sex, psex: suggestion.practitioner?.sex ?? 'm', time: f.time(suggestion.freeFrom) })}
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
          <Button data-tour="assign-confirm" onClick={submit} loading={pending} disabled={!row.candidates.some((c) => c.ok && c.practitionerId === picked)}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
