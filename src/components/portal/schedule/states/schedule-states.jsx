'use client'

// Schedule states (WAVE3_MAP §4.1, frames AR 2013:5340 / 5964 / 6372 · EN 2016:15126 / 15900 / 16535).
// - Loading: the route's top (primary only, disabled) + a skeleton that keeps the page layout. Staff schedules = the
//   drawn grid skeleton (7 rows: header h16 + 6 body rows h40; a 180 staff column + 7 day cells; bars kept INSIDE
//   their cells, Figma's overflow fixed). Leave = 4 stats + table + 3 holiday cards; Doctor = 4 stats + 2 columns;
//   Working days / Rules = the 7-row table.
// - Error: drawn on Working days (danger in a destructive-soft circle · title · body · «جرّب مرة ثانية» primary +
//   «كلّم الدعم» outline → /help). The title follows the tab (inferred copy for the undrawn tabs).
// - Empty: Staff schedules «ما فيه دوامات هالأسبوع» (StaffWeekEmpty, for builder A's page), the in-card leave table
//   Empty (InCardEmpty).
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link, usePathname } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { Skeleton } from '@/components/ui/skeleton'
import { PageStack } from '@/components/portal/pages/module-page'
import { ScheduleTop } from './schedule-top'

/** Which Schedule view a pathname is: 'workingDays' | 'staff' | 'rules' | 'leave' | 'detail'. */
export function scheduleView(pathname = '') {
  const p = pathname.replace(/\/$/, '')
  if (/\/schedule\/staff\/[^/]+$/.test(p)) return 'detail'
  if (p.endsWith('/schedule/staff')) return 'staff'
  if (p.endsWith('/schedule/rules')) return 'rules'
  if (p.endsWith('/schedule/leave')) return 'leave'
  return 'workingDays'
}

function Status({ children }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      {children}
    </div>
  )
}

function StatsSk() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Card key={i} className="min-h-[160px] gap-3 md:p-5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-7 w-16" />
          <Skeleton className="mt-auto h-3 w-32" />
        </Card>
      ))}
    </div>
  )
}

/** Staff schedules grid skeleton (2013:5589): 7 rows, a 180 staff column + 7 day cells. */
export function StaffGridSkeleton() {
  return (
    <Card className="gap-0 overflow-hidden p-0 md:p-0">
      {Array.from({ length: 7 }, (_, r) => (
        <div key={r} className={cn('flex items-center gap-3 p-4', r > 0 && 'border-t border-border')}>
          <div className="w-[180px] shrink-0 max-md:w-28">
            <Skeleton className={cn('w-full', r === 0 ? 'h-4' : 'h-10')} />
          </div>
          {Array.from({ length: 7 }, (_, c) => (
            <div key={c} className="min-w-0 flex-1">
              <Skeleton className={cn('w-full', r === 0 ? 'h-4' : 'h-10')} />
            </div>
          ))}
        </div>
      ))}
    </Card>
  )
}

function TableSk({ n = 7, avatar = false }) {
  return (
    <Card className="gap-0 overflow-hidden p-0 md:p-0">
      <div className="flex items-center gap-6 bg-muted/50 px-5 py-3">
        {Array.from({ length: 5 }, (_, c) => (
          <Skeleton key={c} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="flex min-h-[72px] items-center gap-6 border-t border-border px-5 py-3">
          {avatar && <Skeleton className="size-10 shrink-0 rounded-full" />}
          {Array.from({ length: 5 }, (_, c) => (
            <Skeleton key={c} className={cn('h-3 flex-1', c === 0 && 'flex-[2]')} />
          ))}
        </div>
      ))}
    </Card>
  )
}

function BlockSk({ lines = 4, className }) {
  return (
    <Card className={cn('gap-3 md:p-6', className)}>
      <Skeleton className="h-4 w-36" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn('h-3', i % 2 ? 'w-2/3' : 'w-full')} />
      ))}
    </Card>
  )
}

/** The loading body of one Schedule view. */
export function ScheduleSkeleton({ view }) {
  if (view === 'staff')
    return (
      <Status>
        <StaffGridSkeleton />
      </Status>
    )
  if (view === 'leave')
    return (
      <Status>
        <StatsSk />
        <TableSk n={4} avatar />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <BlockSk key={i} lines={3} className="min-h-[209px]" />
          ))}
        </div>
      </Status>
    )
  if (view === 'detail')
    return (
      <Status>
        <StatsSk />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex flex-col gap-4">
            <BlockSk lines={7} />
            <BlockSk lines={3} />
          </div>
          <div className="flex flex-col gap-4">
            <BlockSk lines={4} />
            <BlockSk lines={3} />
          </div>
        </div>
      </Status>
    )
  return (
    <Status>
      <TableSk n={7} />
    </Status>
  )
}

/** loading.jsx of /schedule/**: the route's top (primary only, disabled) + the view skeleton. */
export function ScheduleLoadingView() {
  const view = scheduleView(usePathname())
  return (
    <PageStack>
      <ScheduleTop primaryOnly disabled />
      <ScheduleSkeleton view={view} />
    </PageStack>
  )
}

/** The Error card (2013:6621): per-view title, the drawn body, Try again + Contact support. */
export function ScheduleError({ view, onRetry }) {
  const t = useTranslations('schedule')
  const tc = useTranslations('common.states')
  return (
    <Card className="items-center justify-center px-6 py-16">
      <div role="alert" className="mx-auto flex w-full max-w-[480px] flex-col items-center gap-4 text-center">
        <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-destructive-soft text-destructive">
          <Icon name="danger" size={28} />
        </div>
        <div className="flex flex-col items-center gap-2">
          <h2 className="type-title text-foreground">{t(`states.error.${view}`)}</h2>
          <p className="type-body-sm text-balance text-muted-foreground">{t('error.body')}</p>
        </div>
        <ActionGroup className="justify-center">
          <Button variant="outline" asChild>
            <Link href="/help">
              <Icon name="headphone" size={16} />
              {tc('contactSupport')}
            </Link>
          </Button>
          <Button onClick={onRetry}>
            <Icon name="refresh" size={16} />
            {tc('tryAgain')}
          </Button>
        </ActionGroup>
      </div>
    </Card>
  )
}

/** error.jsx of /schedule/**: top (primary only, disabled: nothing to save or add without data) + the Error card. */
export function ScheduleErrorView({ retry }) {
  const view = scheduleView(usePathname())
  return (
    <PageStack>
      <ScheduleTop primaryOnly disabled />
      <ScheduleError view={view} onRetry={() => retry?.()} />
    </PageStack>
  )
}

/**
 * Staff schedules Empty (2013:6213 / EN 2016:15903): calendar-2 · «ما فيه دوامات هالأسبوع» · body · primary
 * «انسخ الأسبوع اللي قبل». action = the Button (builder A wires it to the Copy-week alert, gated by staff-schedules).
 * The body uses the Empty's 360 width (Figma's fixed 191 wraps it into a cramped column).
 */
export function StaffWeekEmpty({ action }) {
  const t = useTranslations('schedule.empty')
  return (
    <Card className="items-center justify-center px-6 py-16">
      <Empty icon="calendar-2" title={t('title')} description={t('body')} action={action} />
    </Card>
  )
}

/** In-card Empty (no Card of its own): a table body with no rows, e.g. the leave requests table. */
export function InCardEmpty({ icon = 'calendar-2', title, description, className }) {
  return <Empty icon={icon} title={title} description={description} className={cn('py-10', className)} />
}
