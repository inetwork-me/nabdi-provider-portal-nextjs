'use client'

// «الرعاية المنزلية اليوم» (Home care 56:5796 / EN 61:6858; map §2.4, Q9–Q11). 4 minis 2 × 2 on muted tiles
// (16 «زيارة اليوم» · 5 «خلصت» · 3 «بانتظار التوزيع» in warning · 1 «متأخرة» in destructive), the late strip
// (destructive-soft, clock; «نواف متأخر 12 دقيقة» / «زيارة NB-HV-4821 · وصّلنا للمريض رابط التتبع» → the visit),
// «الممارسين اليوم»: 3 rows (late first, then by load) with the LoadBar «1 من 4 زيارات». Foot: outline «افتح التوزيع»
// → /home-care · primary «وزّع تلقائي» (magic-star) → the Home care AutoAssignDialog in place (dispatch flow; disabled
// with nothing to assign). Arabic: primary rightmost.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { LoadBar } from '@/components/portal/load-bar'
import { PractitionerCell } from '@/components/portal/home-care/shared/practitioner-cell'
import { AutoAssignDialog } from '@/components/portal/home-care/dispatch/auto-assign-dialog'
import { firstName } from '@/components/portal/home-care/dispatch/format'
import { CardFoot, CardHead, DashCard, useDashFormat } from './card-bits'

const MINI_TONE = { awaiting: 'text-warning', late: 'text-destructive' }

function Mini({ k, value }) {
  const t = useTranslations('dashboard.homeCare.minis')
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-lg bg-muted p-4">
      <span className={cn('type-h3 tabular-nums', MINI_TONE[k] ?? 'text-foreground')}>
        <bdi>{value}</bdi>
      </span>
      <span className="type-caption text-muted-foreground sm:truncate">{t(k)}</span>
    </div>
  )
}

export function HomeCareCard({ homeCare, dispatch, className }) {
  const t = useTranslations('dashboard.homeCare')
  const tc = useTranslations('common.errors')
  const f = useDashFormat()
  const [auto, setAuto] = React.useState({ open: false, n: 0 })
  const { minis, late, practitioners } = homeCare

  const autoBtn = (
    <Button key="auto" size="sm" disabled={!dispatch || !homeCare.canAutoAssign} tabIndex={dispatch ? undefined : -1} aria-hidden={dispatch ? undefined : true} onClick={() => setAuto((a) => ({ open: true, n: a.n + 1 }))}>
      <Icon name="magic-star" size={16} />
      {t('auto')}
    </Button>
  )
  return (
    <DashCard data-slot="dashboard-home-care" aria-labelledby="dash-hc" className={className}>
      <CardHead id="dash-hc" title={t('title')} />
      <div className="grid grid-cols-2 gap-3">
        <Mini k="visitsToday" value={minis.visitsToday} />
        <Mini k="done" value={minis.done} />
        <Mini k="awaiting" value={minis.awaiting} />
        <Mini k="late" value={minis.late} />
      </div>

      {late && (
        <Link
          href={`/home-care/visits/${late.visitId}`}
          className="flex items-start gap-3 rounded-lg bg-destructive-soft p-4 outline-none transition-colors hover:bg-destructive-soft/80 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon name="clock" size={20} className="mt-0.5 shrink-0 text-destructive" aria-hidden="true" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="type-label-sm text-destructive-soft-foreground">
              {t('late.title', { name: firstName(late.practitioner?.name, f.locale), sex: late.practitioner?.sex === 'f' ? 'f' : 'm', min: late.lateMin })}
            </span>
            <span className="type-caption text-destructive-soft-foreground">
              {t(late.trackingSent ? 'late.tracking' : 'late.noTracking', { id: late.visitId })}
            </span>
          </span>
        </Link>
      )}

      {practitioners.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="type-label-sm text-foreground">{t('practitioners')}</h3>
          <ul className="flex flex-col gap-3">
            {practitioners.map((p) => (
              <li key={p.id}>
                <PractitionerCell
                  practitioner={p}
                  trailing={<LoadBar done={p.today.done} capacity={p.today.total} label={t('load', { done: p.today.done, total: p.today.total })} className="w-[140px] max-sm:w-24" />}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      <CardFoot>
        <ActionGroup>
          <Button variant="outline" size="sm" asChild>
            <Link href="/home-care">{t('dispatch')}</Link>
          </Button>
          {dispatch ? (
            autoBtn
          ) : (
            <SimpleTooltip key="auto" label={tc('forbidden')}>
              <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${t('auto')}. ${tc('forbidden')}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
                {autoBtn}
              </span>
            </SimpleTooltip>
          )}
        </ActionGroup>
      </CardFoot>
      {dispatch && <AutoAssignDialog key={auto.n} open={auto.open} onClose={() => setAuto((a) => ({ ...a, open: false }))} />}
    </DashCard>
  )
}
