'use client'

// Dialog · Auto-assign (AR 2031:4512 / EN 2037:17383; map §3, rules §7.2). Opened by the page primary «وزّع تلقائي»
// (Daily dispatch, Visits). On open it runs the preview (POST auto-assign { check: true }): the bordered list of
// «patient · time» ↔ practitioner (primary, medium), visits nobody can take (builder copy, not drawn), the Warning Alert
// per late practitioner (D5, base `lateNote`) and the Default Alert «تقدر تغيّر …». «وزّع الكل» assigns the previewed
// visits (ids of the preview, so a visit that arrives meanwhile isn't assigned unseen) → toast auto.
// v1.2 (brief §7.7): practitioner AND vehicle — rows read «منى القحطاني · HC-01» (row.vehicleCode from the preview);
// the description says vehicles missing the kit are left out.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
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
import { notify } from '@/components/nabdi/notify'
import { firstName, ltr, useHomeCareFormat } from './format'

export function AutoAssignDialog({ open, onClose }) {
  const t = useTranslations('homeCare')
  const td = useTranslations('homeCare.dialogs.auto')
  const f = useHomeCareFormat()
  const { run, check, pending, errorText } = useModuleAction('homeCare')
  // Remounted per opening (key in the provider), so every open starts from the loading preview.
  const [state, setState] = React.useState({ status: 'loading' })

  React.useEffect(() => {
    if (!open) return
    let live = true
    check('auto-assign', { check: true })
      .then((res) => live && setState({ status: 'ready', preview: res }))
      .catch((e) => live && setState({ status: e.code === 'nothingToAssign' ? 'none' : 'error', error: errorText(e.code) }))
    return () => {
      live = false
    }
  }, [open, check, errorText])

  const preview = state.preview
  const total = preview ? preview.assigned.length + preview.unplaced.length : 0
  const ready = state.status === 'ready' && preview.assigned.length > 0

  // N12: the previewed pairs go with the run; if loads changed meanwhile the server answers 409 previewChanged with a
  // fresh preview, shown here with the error copy (nothing was assigned).
  const submit = async () => {
    const ids = [...preview.assigned.map((a) => a.id), ...preview.unplaced.map((u) => u.id)]
    const pairs = preview.assigned.map((a) => ({ id: a.id, practitionerId: a.practitionerId }))
    try {
      const res = await run('auto-assign', { ids, pairs }, { silent: true, success: (r) => [t('toasts.auto', { count: r.count }), t('toasts.autoDesc')] })
      if (res) onClose()
    } catch (e) {
      if (e.code === 'previewChanged' && e.data?.preview) setState({ status: 'ready', preview: e.data.preview, changed: errorText(e.code) })
      else notify.error(errorText(e.code))
    }
  }

  const pracName = (id) => preview.assigned.find((a) => a.practitionerId === id)?.practitioner
  const reasonText = (r) => (t.has(`reason.${r}`) ? t(`reason.${r}`, { sex: 'm' }) : t('errors.unavailable'))

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && !pending && onClose()}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription className={state.status === 'ready' ? undefined : 'sr-only'}>
            {state.status === 'ready' ? td('desc', { n: total, m: String(total) }) : td('listLabel')}
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody data-tour="auto-assign-preview" className="gap-3" aria-busy={state.status === 'loading' || undefined}>
          {state.status === 'loading' && (
            <div className="flex flex-col gap-3 rounded-lg border border-border px-4 py-3" role="status">
              {Array.from({ length: 3 }, (_, i) => (
                <div key={i} className="flex items-center justify-between gap-4 py-1.5">
                  <Skeleton className="h-3.5 w-44" />
                  <Skeleton className="h-3.5 w-28" />
                </div>
              ))}
            </div>
          )}
          {state.status === 'none' && (
            <Alert>
              <AlertTitle>{td('none')}</AlertTitle>
            </Alert>
          )}
          {state.status === 'error' && (
            <Alert variant="destructive" live>
              <AlertTitle>{state.error}</AlertTitle>
            </Alert>
          )}
          {state.status === 'ready' && (
            <>
              {state.changed && (
                <Alert variant="warning" live>
                  <AlertTitle>{state.changed}</AlertTitle>
                </Alert>
              )}
              <ul aria-label={td('listLabel')} className="flex flex-col rounded-lg border border-border py-1">
                {preview.assigned.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <span className="min-w-0 truncate type-body-sm text-foreground">
                      {f.name(a.patient?.name)} · {f.time(a.time)}
                    </span>
                    <span className="shrink-0 type-label-sm text-primary">
                      {a.vehicleCode ? td('row', { name: f.name(a.practitioner?.name), code: ltr(a.vehicleCode) }) : f.name(a.practitioner?.name)}
                    </span>
                  </li>
                ))}
                {preview.unplaced.map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <span className="shrink-0 type-body-sm text-foreground">{ltr(u.id)}</span>
                    <span className="min-w-0 truncate type-body-sm text-muted-foreground">{td('unplaced', { reason: reasonText(u.reason) })}</span>
                  </li>
                ))}
              </ul>
              {preview.lateNotes.map((n) => {
                const p = pracName(n.practitionerId)
                return (
                  <Alert key={n.practitionerId} variant="warning">
                    <AlertTitle>{t('lateNote', { name: firstName(p?.name, f.locale), n: String(n.lateMin), sex: p?.sex ?? 'm' })}</AlertTitle>
                  </Alert>
                )
              })}
              <Alert>
                <AlertTitle>{td('change')}</AlertTitle>
              </Alert>
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('actions.cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="auto-assign-confirm" onClick={submit} loading={pending} disabled={!ready}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
