'use client'

// Dialog · Resolve conflict (AR 2013:4664 / EN 2016:17521; map §3.5, §5.2). Dialog 512 (Bottom Sheet below md):
// «تعارض بدوام د. خالد المطيري» · «الثلاثاء 6 رجب · عنده دوامين بنفس الوقت». Compare tiles: this branch (info-soft)
// at the start side, the other branch (destructive-soft) after it (Figma's AR tiles aren't mirrored; fixed).
// «كيف نحله؟» Radio Choice Rows: trim this branch's shift to the other's start (the moved count and the cover come
// from the resolve-conflict dry run, «ينتقل موعدين لد. فهد العنزي») · cancel the other branch's shift («نبلغ مدير
// فرع …»). «تراجع» · «حل التعارض» → toast T7 «انحل التعارض» / «دوام العزيزية ينتهي 4:00 م».
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { toMin } from '@/lib/domain/availability'
import { useModuleAction } from '@/hooks/use-module-action'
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
import { branchBare, branchShort, count, hijriDayLabel, timeLabel } from '../hours/format'

/** Where the trim lands: end at the other's start, or start at its end; null when the other covers this shift. */
export function trimOf(shift, other) {
  if (!shift || !other) return null
  if (toMin(other.from) > toMin(shift.from)) return { edge: 'end', time: other.from }
  if (toMin(other.to) < toMin(shift.to)) return { edge: 'start', time: other.to }
  return null
}

/** conflict: null | { staff, date, shift, other, otherBranch }; branch = this page's branch. */
export function ResolveConflictDialog({ conflict, onOpenChange, branch }) {
  const locale = useLocale()
  const t = useTranslations('schedule.dialogs.conflict')
  const ts = useTranslations('schedule.dialogs.shift')
  const tt = useTranslations('schedule.toasts.week')
  const { run, check, pending } = useModuleAction('schedule')
  const id = React.useId()
  const [shown, setShown] = React.useState(conflict)
  const [option, setOption] = React.useState('trim')
  const [preview, setPreview] = React.useState(null) // { state: 'loading'|'ok'|'busy'|'none', count, cover }
  const c = conflict ?? shown
  const trim = trimOf(c?.shift, c?.other)
  if (conflict && conflict !== shown) {
    setShown(conflict)
    setOption(trimOf(conflict.shift, conflict.other) ? 'trim' : 'cancel-other')
    setPreview({ state: 'loading' })
  }

  React.useEffect(() => {
    if (!conflict || !trimOf(conflict.shift, conflict.other)) return undefined
    let live = true
    // branchId = the page's ?branch= (review S2: the action looks the shift up in that branch).
    check('resolve-conflict', { shiftId: conflict.shift.id, otherId: conflict.other.id, option: 'trim', check: true, branchId: branch?.id })
      .then((r) => live && setPreview({ state: r.count ? 'ok' : 'none', count: r.count, cover: r.cover }))
      .catch((e) => live && setPreview({ state: e.code === 'coverBusy' ? 'busy' : 'none', count: e.data?.count ?? 0 }))
    return () => {
      live = false
    }
  }, [conflict, check, branch?.id])

  const here = branchBare(branch, locale)
  const there = branchBare(c?.otherBranch, locale)
  const range = (x) => (x ? ts('range', { from: timeLabel(x.from, locale), to: timeLabel(x.to, locale) }) : '')
  const trimLabel = trim ? t(trim.edge === 'end' ? 'trimEnd' : 'trimStart', { branch: here, time: timeLabel(trim.time, locale) }) : ''
  const trimDesc =
    preview?.state === 'loading'
      ? t('trimChecking')
      : preview?.state === 'busy'
        ? t('trimBusy')
        : preview?.state === 'ok'
          ? t('trimMoves', { ...count(preview.count), cover: pick(preview.cover?.name, locale) })
          : t('trimNone')
  const canTrim = Boolean(trim) && preview?.state !== 'busy' && preview?.state !== 'loading'
  const choice = option === 'trim' && !canTrim && preview?.state === 'busy' ? 'cancel-other' : option

  const resolve = async () => {
    const res = await run(
      'resolve-conflict',
      { shiftId: c.shift.id, otherId: c.other.id, option: choice, branchId: branch?.id },
      {
        success: (r) => [
          tt('conflict'),
          r.option === 'cancel-other'
            ? tt('conflictCancelled', { branch: there })
            : tt(trim?.edge === 'start' ? 'conflictTrimStart' : 'conflictTrimEnd', { branch: here, time: timeLabel(trim?.edge === 'start' ? r.from : r.to, locale) }),
        ],
      },
    )
    if (res) onOpenChange(false)
  }

  return (
    <ResponsiveDialog open={Boolean(conflict)} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('title', { name: pick(c?.staff?.name, locale) })}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{c ? t('description', { day: hijriDayLabel(c.date, locale) }) : null}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody>
          <div className="grid grid-cols-2 gap-3">
            {[
              { key: 'here', b: branch, x: c?.shift, tone: 'bg-info-soft text-info-soft-foreground' },
              { key: 'there', b: c?.otherBranch, x: c?.other, tone: 'bg-destructive-soft text-destructive-soft-foreground' },
            ].map((tile) => (
              <div key={tile.key} className={cn('flex flex-col gap-1 rounded-[10px] p-3', tile.tone)}>
                <span className="type-label-sm">{branchShort(tile.b, locale)}</span>
                <span className="type-caption">{range(tile.x)}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <span id={`${id}-q`} className="type-label-sm text-foreground">
              {t('question')}
            </span>
            <RadioGroup data-tour="conflict-options" aria-labelledby={`${id}-q`} value={choice} onValueChange={setOption} className="gap-1">
              {trim && <ChoiceRow control="radio" value="trim" label={trimLabel} description={trimDesc} disabled={!canTrim} />}
              <ChoiceRow control="radio" value="cancel-other" label={t('cancelOther', { branch: there })} description={t('cancelOtherDesc', { branch: there })} />
            </RadioGroup>
          </div>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('back')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="conflict-confirm" onClick={resolve} disabled={pending || (choice === 'trim' && !canTrim)} loading={pending}>
            {t('resolve')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
