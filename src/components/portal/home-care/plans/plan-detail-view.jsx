'use client'

// Care plan detail (AR 2028:3478 / EN 2037:13779; 768 2028:4166 / 2037:14629; map §2.3).
// 4 Stat Cards (equal height): Sessions «5 / 12» · Next session «6 رجب» · Attendance «100%» · Plan total «2,160.00».
// Body ≥ 1024: Sessions card (main) | side 400 (Goals, Patient). Below 1024: Goals → Sessions → Patient.
// Sessions card: head (title + Outline sm «أضف جلسة») + one shared SessionRow per session (by date), the in-session row
// on primary-soft. Captions: done = the session note; in session = «ماجد السبيعي عنده الحين» (gendered on the patient);
// upcoming = the practitioner (the shared row puts the time on the date line).
// Patient card: avatar, name, «ذكر · 52 سنة · بدر», referrer / surgery / payment rows, Info Alert. No contacts, ever.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { StatCard } from '@/components/nabdi/stat-card'
import { SessionRow } from '@/components/portal/home-care/shared'
import { usePlanFormat } from './format'
import { usePlans } from './overlays'
import { usePageContext } from '@/components/portal/pages/page-context'
import { access } from '@/lib/domain/roles'
import { PlanBar } from './plans-view'

function Stats({ detail, today }) {
  const t = useTranslations('homeCare.plans.detail.stats')
  const f = usePlanFormat(today)
  const { plan, stats, patient } = detail
  const { n, total, inSession, done } = stats.progress
  const current = detail.sessions.find((x) => x.status === 'in-session')
  let next
  if (plan.status === 'done') next = { value: t('nextFinished'), caption: plan.finishedAt ? f.dayYear(plan.finishedAt.slice(0, 10)) : null }
  else if (plan.status === 'paused') next = { value: t('nextPaused'), caption: plan.pauseNote ? f.name(plan.pauseNote) : null }
  else if (stats.next) next = { value: f.day(stats.next.date), caption: `${f.weekday(stats.next.date)} · ${f.time(stats.next.time)}` }
  else next = { value: t('nextNone'), caption: t('nextNoneSub') }
  const att = stats.attendance
  const items = [
    { key: 'sessions', icon: 'task', label: t('sessions'), value: `${n} / ${total}`, caption: inSession && current ? t('sessionsNow', { n: String(current.no) }) : t('sessionsDone', { done }) },
    { key: 'next', icon: 'calendar-1', label: t('next'), value: next.value, caption: next.caption },
    { key: 'attendance', icon: 'tick-circle', label: t('attendance'), value: f.pct(att.pct), caption: att.missed ? t('attendanceMissed', { missed: att.missed, sex: patient?.sex ?? 'm' }) : t('attendanceNone', { sex: patient?.sex ?? 'm' }) },
    { key: 'value', icon: 'wallet-money', label: t('value'), value: f.amount(stats.total), caption: <bdi>{t('valueSub', { count: stats.count, price: f.amount(stats.perSessionHalalas) })}</bdi> },
  ]
  return (
    <div data-tour="plan-stats" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((x) => (
        <StatCard key={x.key} data-stat={x.key} label={x.label} icon={x.icon} value={x.value} caption={x.caption} />
      ))}
    </div>
  )
}

function SessionsCard({ detail, today }) {
  const td = useTranslations('homeCare.plans.detail')
  const tc = useTranslations('common.errors')
  const tr = useTranslations('homeCare.plans.detail.reasons')
  const th = useTranslations('homeCare')
  const tl = useTranslations('homeCare.plans.list')
  const f = usePlanFormat(today)
  const { role } = usePageContext()
  const withVehicles = role === undefined || access(role, 'vehicle-kit-check') === 'full'
  const plans = usePlans()
  const sex = detail.patient?.sex ?? 'm'
  const rows = [...detail.sessions].filter((x) => x.status !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time) || a.no - b.no)
  const why = detail.reasons?.addSession
  const reason = !why ? null : why === 'role' ? tc('forbidden') : why === 'closing' ? th('closingTip') : detail.plan.status === 'done' ? tr('done') : tr('paused')
  const label = td('sessions.add')
  const btn = (
    <Button data-tour="plan-add-session" variant="outline" size="sm" disabled={Boolean(reason)} tabIndex={reason ? -1 : undefined} aria-hidden={reason ? 'true' : undefined} onClick={() => plans.openAddSession(detail)} className="after:absolute after:-inset-y-1.5">
      <Icon name="add" size={16} />
      {label}
    </Button>
  )
  return (
    <Card data-tour="plan-sessions" className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex items-center justify-between gap-3 px-5 py-4">
        <h2 className="type-title text-foreground">{td('sessions.title')}</h2>
        {reason ? (
          <SimpleTooltip label={reason}>
            <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${label}. ${reason}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {btn}
            </span>
          </SimpleTooltip>
        ) : (
          btn
        )}
      </div>
      {/* v1.2 (2028:3478): sessions with a vehicle end «· HC-03» — roles with vehicles only. */}
      <ol aria-label={td('sessions.listLabel')} className="divide-y divide-border border-t border-border">
        {rows.map((s) => {
          const current = s.status === 'in-session'
          let session = s
          let showPractitioner = true
          if (current) {
            session = { ...s, caption: td('sessions.withNow', { name: f.name(s.practitioner?.name), sex }) }
            showPractitioner = false
          } else if (s.status === 'done' || s.status === 'missed') showPractitioner = !s.caption
          return (
            <li key={`${s.no}-${s.date}`} className={cn(current && 'bg-primary-soft')}>
              <SessionRow
                session={session}
                showPractitioner={showPractitioner}
                time={['done', 'missed', 'cancelled'].includes(s.status) ? 'none' : current || s.date === today ? 'title' : 'caption'}
                dateLabel={s.date === today ? tl('today') : undefined}
                vehicleCode={withVehicles ? s.vehicleCode : null}
                className="px-5"
              />
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

function GoalsCard({ detail, today }) {
  const td = useTranslations('homeCare.plans.detail.goals')
  const f = usePlanFormat(today)
  const goals = detail.plan.goals ?? []
  return (
    <Card data-tour="plan-goals-card" className="gap-3.5 md:p-6">
      <h2 className="type-title text-foreground">{td('title')}</h2>
      {goals.length ? (
        <ul className="flex flex-col gap-3.5">
          {goals.map((g) => {
            const pct = Math.round((g.reached ? 1 : (g.ratio ?? 0)) * 100)
            const name = f.name(g.name)
            return (
              <li key={g.id} className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="type-label-sm text-foreground">{name}</span>
                  {g.now && <span className="shrink-0 type-caption text-muted-foreground">{f.name(g.now)}</span>}
                </div>
                <PlanBar value={pct} tone={g.reached || pct >= 100 ? 'success' : 'primary'} label={`${name}: ${f.pct(pct)}`} />
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="type-body-sm text-muted-foreground">{td('empty')}</p>
      )}
    </Card>
  )
}

function PatientCard({ detail, today }) {
  const tp = useTranslations('homeCare.plans.detail.patient')
  const f = usePlanFormat(today)
  const { patient, plan, referrer } = detail
  if (!patient) return null
  // The referrer's clinic specialty reads short as drawn (2028:3478 «· عظام» / "· Ortho"); unknown ones stay full.
  const specKey = String(referrer?.specialty?.en ?? '').toLowerCase().replace(/[^a-z]+/g, '-')
  const specialty = (x) => (specKey && tp.has(`specialtyShort.${specKey}`) ? tp(`specialtyShort.${specKey}`) : f.name(x))
  const meta = [tp('sex', { sex: patient.sex ?? 'm' }), patient.age != null ? tp('age', { n: patient.age }) : null, f.name(patient.district?.name)].filter(Boolean).join(' · ')
  const rows = [
    referrer && { key: 'referrer', label: tp('referrer'), value: [f.name(referrer.name), specialty(referrer.specialty)].filter(Boolean).join(' · ') },
    plan.surgery && { key: 'surgery', label: tp('surgery'), value: [f.name(plan.surgery.name), plan.surgery.date ? f.day(plan.surgery.date) : null].filter(Boolean).join(' · ') },
    plan.payment && { key: 'payment', label: tp('payment'), value: plan.payment.paid ? tp('paid') : tp('due') },
  ].filter(Boolean)
  return (
    <Card data-tour="plan-patient-card" className="gap-4 md:p-6">
      <h2 className="type-title text-foreground">{tp('title')}</h2>
      <div className="flex items-center gap-3">
        <Avatar className="size-10 text-sm" aria-hidden="true">
          <AvatarFallback className="bg-primary/10 font-medium text-primary">{f.name(patient.initials)}</AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col">
          <span className="type-label text-foreground">{f.name(patient.name)}</span>
          <span className="type-caption text-muted-foreground">{meta}</span>
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.key} className="flex items-start justify-between gap-4">
              <dt className="shrink-0 type-body-sm text-muted-foreground">{r.label}</dt>
              <dd className="min-w-0 text-end type-label-sm text-foreground">{r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <Alert variant="info">
        <AlertTitle>{tp('releaseNote')}</AlertTitle>
      </Alert>
    </Card>
  )
}

/** detail: planDetail(); today: formOptions().today. */
export function PlanDetailView({ detail, today }) {
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <Stats detail={detail} today={today} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0 lg:col-start-2 lg:row-start-1">
          <GoalsCard detail={detail} today={today} />
        </div>
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <SessionsCard detail={detail} today={today} />
        </div>
        <div className="min-w-0 lg:col-start-2 lg:row-start-2">
          <PatientCard detail={detail} today={today} />
        </div>
      </div>
    </div>
  )
}
