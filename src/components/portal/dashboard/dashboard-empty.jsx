'use client'

// Dashboard Empty / set-up (A 59:6342 / EN 61:9842; Wave 7 map §2.6, D5, D14, D15). Greeting «أهلًا يا سارة» is the
// layout's (dashboard-top). Two cards, equal height: set-up (wide) + help (380).
// Set-up: title + badge «1 من 5», body, Progress (done / total), 5 step rows (done → success tick tile + «خلصت» badge;
// else the step number tile + its button: the first not-done step primary, the rest outline, as drawn) → /settings,
// /services, /schedule, /settings/bank, /settings/users.
// Help: the account manager (avatar + «مدير حسابكم في نبضي» + body), the tour tip, «أكثر الأسئلة عند البداية» (link rows
// → /help?article=<id>), foot outline «كلّم مدير الحساب» (call → Support dialog preset to the manager) + primary
// «ابدأ الجولة» (teacher → the firstDay tour). Arabic: primary rightmost.
// Steps come from the live set-up state. Taiba is fully set up, so the page only shows through dev `?state=empty`;
// there every step would read «خلصت», so that preview shows the drawn new account (only the facility details done).
// The sidebar / rail counters are hidden while Empty shows (design log: "sidebar counters hidden").
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { LinkRows } from '@/components/portal/help/link-row'
import { useSupport } from '@/components/portal/help/support-provider'
import { HideNavCounts } from '@/components/portal/app-shell/page-crumbs'
import { useTourStart } from '@/components/portal/tours/use-tour-start'
import { SETUP_FAQ, articleHref } from '@/lib/domain/dashboard'
import { CardFoot, DashCard, useDashFormat } from './card-bits'

/** The drawn new account (59:6342) for the dev preview of a set-up account. */
function previewSetup(setup) {
  if (!setup.complete) return setup
  const steps = setup.steps.map((s) => ({ ...s, done: s.key === 'facility' }))
  return { ...setup, steps, done: 1, next: steps.find((s) => !s.done)?.key ?? null }
}

function StepRow({ step, n, primary }) {
  const t = useTranslations('dashboard.setup')
  return (
    <li>
      <Separator />
      <div className="flex min-h-11 flex-wrap items-center gap-3 py-4">
        {step.done ? (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-success-soft text-success" aria-hidden="true">
            <Icon name="tick-circle" size={18} />
          </span>
        ) : (
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted type-label-sm tabular-nums text-muted-foreground" aria-hidden="true">
            {n}
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="type-label text-foreground">{t(`steps.${step.key}.title`)}</span>
          <span className="type-caption text-muted-foreground">{t(`steps.${step.key}.desc`)}</span>
        </div>
        {step.done ? (
          <Badge variant="success">{t('done')}</Badge>
        ) : (
          <Button variant={primary ? 'default' : 'outline'} size="sm" asChild>
            <Link href={step.href}>{t(`steps.${step.key}.action`)}</Link>
          </Button>
        )}
      </div>
    </li>
  )
}

export function DashboardEmpty({ data }) {
  const t = useTranslations('dashboard.setup')
  const th = useTranslations('dashboard.help')
  const f = useDashFormat()
  const router = useRouter()
  const support = useSupport()
  const { start, pending } = useTourStart()
  const setup = previewSetup(data.setup)
  const pct = Math.round((setup.done / setup.total) * 100)
  const manager = data.manager
  const managerName = manager ? f.pick(manager.name) : null

  return (
    <div data-slot="dashboard-empty" className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-6">
      <HideNavCounts />
      <DashCard aria-labelledby="dash-setup">
        <div className="flex items-center justify-between gap-3">
          <h2 id="dash-setup" className="type-title text-foreground">
            {t('title')}
          </h2>
          <Badge variant="primary">{t('badge', { done: String(setup.done), total: String(setup.total) })}</Badge>
        </div>
        <p className="type-body-sm text-muted-foreground">{t('body')}</p>
        <Progress value={pct} aria-label={t('badge', { done: String(setup.done), total: String(setup.total) })} className="h-1.5" />
        <ol className="flex flex-col">
          {setup.steps.map((s, i) => (
            <StepRow key={s.key} step={s} n={i + 1} primary={s.key === setup.next} />
          ))}
        </ol>
      </DashCard>

      <DashCard aria-labelledby="dash-help">
        <h2 id="dash-help" className="type-title text-foreground">
          {th('title')}
        </h2>
        {manager && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Avatar initials={f.pick(manager.initials)} />
              <div className="flex min-w-0 flex-col">
                <span className="type-label text-foreground">{managerName}</span>
                <span className="type-caption text-muted-foreground">{th('managerRole')}</span>
              </div>
            </div>
            <p className="type-body-sm text-muted-foreground">{th('managerBody')}</p>
          </div>
        )}
        <div className="flex flex-col gap-1 rounded-lg bg-muted p-4">
          <span className="type-label-sm text-primary">{th('tour.title')}</span>
          <span className="type-caption text-muted-foreground">{th('tour.body')}</span>
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="type-label-sm text-foreground">{th('faqTitle')}</h3>
          <LinkRows items={SETUP_FAQ.map((q) => ({ key: q.key, label: th(`faq.${q.key}`), onClick: () => router.push(articleHref(q.articleId)) }))} />
        </div>
        <CardFoot className="pt-4">
          {/* Both buttons grow: side by side when they fit (AR, as drawn), else each on its own full-width line (EN at
              1440: «Contact your manager» + «Start the tour» don't fit 380), primary last. Never a wrapped label. */}
          <ActionGroup className="w-full *:grow">
            <Button variant="outline" onClick={() => support?.open(managerName ? { managerName } : undefined)}>
              <Icon name="call" size={16} />
              {th('contact')}
            </Button>
            <Button onClick={() => start('firstDay')} loading={pending}>
              <Icon name="teacher" size={16} />
              {th('startTour')}
            </Button>
          </ActionGroup>
        </CardFoot>
      </DashCard>
    </div>
  )
}
