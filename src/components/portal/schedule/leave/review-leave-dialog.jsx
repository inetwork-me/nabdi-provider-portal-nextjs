'use client'

// Review leave (AR 2013:4213 / EN 2016:17285; WAVE3_MAP §3.2, §5.4). Dialog 512: title «طلب إجازة د. نوف الدوسري»,
// description «إجازة سنوية من 11 إلى 13 رجب 1448»; key/value rows (السبب · قدّمته «2 رجب · من التطبيق»); the affected
// list (shared AffectedBookings: first 3 + «و3 مواعيد ثانية»), the question and 3 radio Choice Rows:
//   move «ننقلها لد. <cover>» + «عندها نفس الأوقات فاضية» (disabled with «ما فيه طبيب فاضي بنفس الأوقات» when no
//   same-clinic doctor is free at every time) · patient-picks · cancel-refund; helper caption (channels).
// No affected bookings → the success Alert «ما فيه مواعيد متأثرة بهالفترة.» instead of the list and the options.
// Footer: «ارفض» (Outline → Decline dialog) · primary per choice («وافق وانقل المواعيد» drawn; the other two labels
// inferred). On approve: POST approve-leave → toast T4 (body per handling) → refresh.
import * as React from 'react'
import { useTranslations } from 'next-intl'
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
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { AffectedBookings } from '../shared/affected-bookings'
import { shortName, staffSex, useLeaveFormat } from './leave-format'

function KV({ label, value }) {
  return (
    <div className="flex items-start justify-between gap-4 type-body-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-end font-medium text-foreground">{value}</span>
    </div>
  )
}

/** <ReviewLeaveDialog leave={row | null} onOpenChange onDecline(row) /> — open while `leave` is set. */
export function ReviewLeaveDialog({ leave, onOpenChange, onDecline }) {
  const t = useTranslations('schedule.dialogs.reviewLeave')
  const tt = useTranslations('schedule.toasts.leave')
  const tType = useTranslations('schedule.leaveType')
  const f = useLeaveFormat()
  const { run, check, pending } = useModuleAction('schedule')
  const [shown, setShown] = React.useState(leave)
  if (leave && leave !== shown) setShown(leave)
  const lv = leave ?? shown
  // The live check, keyed by leave id (a stale answer for another leave reads as «checking»).
  const [result, setResult] = React.useState({ id: null, impact: null, handling: 'move' })
  const [picked, setPicked] = React.useState({ id: null, handling: null })
  const id = lv?.id
  const impact = result.id === id ? result.impact : null
  const handling = picked.id === id && picked.handling ? picked.handling : result.id === id ? result.handling : 'move'
  const setHandling = (h) => setPicked({ id, handling: h })

  React.useEffect(() => {
    if (!leave?.id) return
    let live = true
    const key = leave.id
    check('leave-impact', { leaveId: key })
      .then((res) => live && setResult({ id: key, impact: res, handling: res.covers?.length ? 'move' : 'patient-picks' }))
      .catch(() => live && setResult({ id: key, impact: { count: 0, rows: [], covers: [], failed: true }, handling: 'move' }))
    return () => {
      live = false
    }
  }, [leave?.id, check])

  if (!lv) return null
  const name = f.name(lv.staff)
  const sex = staffSex(lv.staff)
  const cover = impact?.covers?.[0] ?? null
  const count = impact?.count ?? 0
  const reason = pick(lv.reason, f.locale)
  const note = pick(lv.note, f.locale)

  const approve = async () => {
    const res = await run(
      'approve-leave',
      // branchId = the leave's branch (review S2: approve / decline look the leave up in the branch sent).
      { id, branchId: lv.branchId, handling: count ? handling : undefined, coverId: count && handling === 'move' ? cover?.id : undefined },
      {
        success: (r) => {
          const n = r.count ?? 0
          if (!n || !r.handling) return [tt('approved'), tt('approvedNone', { name, period: f.period(lv.from, lv.to) })]
          if (r.handling === 'move') return [tt('approved'), tt('approvedMove', { count: f.count('moved', r.moved?.length ?? n), name: shortName(r.cover, f.locale) })]
          if (r.handling === 'patient-picks') return [tt('approved'), tt('approvedPick', { count: f.count('bookings', n) })]
          return [tt('approved'), tt('approvedCancel', { count: f.count('cancelled', n) })]
        },
      },
    )
    if (res) onOpenChange?.(false)
  }

  const label = count ? t(`approve.${handling}`) : t('approve.none')

  return (
    <ResponsiveDialog open={Boolean(leave)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{t('description', { type: tType(lv.type), period: f.period(lv.from, lv.to, { year: true }) })}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-5">
          <div className="flex flex-col gap-2">
            {reason ? <KV label={t('reason')} value={reason} /> : null}
            {note ? <KV label={t('note')} value={note} /> : null}
            {lv.submittedAt ? <KV label={t('submitted', { sex })} value={t('submittedValue', { date: f.hijriShort(lv.submittedAt.slice(0, 10)), via: t(`via.${lv.via === 'app' ? 'app' : 'portal'}`) })} /> : null}
          </div>
          {!impact ? (
            <div role="status" aria-busy="true" className="flex flex-col gap-2">
              <span className="sr-only">{t('checking')}</span>
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : count === 0 ? (
            <Alert variant="success">
              <AlertDescription>{t('noneAffected')}</AlertDescription>
            </Alert>
          ) : (
            <>
              <AffectedBookings rows={impact.rows} title={t('affected')} countLabel={f.count('bookings', count)} moreLabel={(n) => t('more', { n, m: String(n) })} />
              <fieldset data-tour="leave-handling" className="flex flex-col gap-3">
                <legend className="mb-3 type-label-sm text-foreground">{t('question')}</legend>
                <RadioGroup value={handling} onValueChange={setHandling} className="gap-3">
                  <ChoiceRow
                    control="radio"
                    value="move"
                    disabled={!cover}
                    label={cover ? t('move', { name: f.name(cover) }) : t('moveNone')}
                    description={cover ? t('moveDesc', { sex: staffSex(cover) }) : t('moveNoneDesc')}
                  />
                  <ChoiceRow control="radio" value="patient-picks" label={t('pick')} description={t('pickDesc')} />
                  <ChoiceRow control="radio" value="cancel-refund" label={t('cancel')} description={t('cancelDesc')} />
                </RadioGroup>
              </fieldset>
              <p className="type-caption text-muted-foreground">{t('helper')}</p>
            </>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange?.(false)
              onDecline?.(lv)
            }}
          >
            {t('decline')}
          </Button>
          <Button data-tour="leave-approve-confirm" onClick={approve} loading={pending} disabled={!impact}>
            {label}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
