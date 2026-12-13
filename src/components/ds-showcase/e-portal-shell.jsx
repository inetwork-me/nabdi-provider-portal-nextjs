'use client'

// Showcase E — Provider Portal shell (builder A, WAVE0 map B1–B6). Component copy lives in messages/*/shell.json;
// the demo copy below is word for word from file A (Shell 9:54 / 13:7524, 11:2090, 17:5726, 56:5028 / 61:6721).
// Demo-only labels (frame captions, "Try the … toast") are showcase text, not product copy.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { ToastCard } from '@/components/ui/sonner'
import { railItemClass, useEndSide } from '@/components/nabdi/rail-item'
import { PortalSidebar, ProviderTile } from '@/components/portal/portal-sidebar'
import { PortalRail } from '@/components/portal/portal-rail'
import { PortalHeader } from '@/components/portal/portal-header'
import { BookingsStatusPill, useBookingsStatusActions } from '@/components/portal/bookings-status'
import { PauseDialog } from '@/components/portal/pause-dialog'
import { PausedBanner } from '@/components/portal/paused-banner'
import { BranchSwitcher } from '@/components/portal/branch-switcher'
import { UserMenu } from '@/components/portal/user-menu'
import { TabsRow, ActionsRow, GreetingRow } from '@/components/portal/page-top'
import { DEMO_BRANCHES, DEMO_COUNTS, DEMO_PROVIDER, DEMO_USER } from '@/components/portal/nav-config'

/* ---------- framed preview box ---------- */
function Frame({ className, children, label }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {label && <div className="type-label-xs text-muted-foreground">{label}</div>}
      <div className={cn('overflow-hidden rounded-xl border border-border bg-background', className)}>{children}</div>
    </div>
  )
}

const D = {
  home: { ar: 'الرئيسية', en: 'Home' },
  bookings: { ar: 'الحجوزات', en: 'Bookings' },
  tabs: [
    { value: 'requests', label: { ar: 'الطلبات الجديدة', en: 'New requests' } },
    { value: 'calendar', label: { ar: 'التقويم', en: 'Calendar' } },
    { value: 'list', label: { ar: 'القائمة', en: 'List' } },
    { value: 'check-ins', label: { ar: 'الحضور اليوم', en: "Today's check-ins" } },
  ],
  export: { ar: 'تصدير', en: 'Export' },
  newBooking: { ar: 'حجز جديد', en: 'New booking' },
  checkIn: { ar: 'سجّل حضور مريض', en: 'Check in a patient' },
  greeting: { ar: 'صباح الخير يا سارة', en: 'Good morning, Sarah' },
  homeCareTip: { ar: 'الرعاية المنزلية · 3 بانتظار الإسناد', en: 'Home care · 3 awaiting assignment' },
  allBranches: { ar: 'كل الفروع', en: 'All branches' },
}

/**
 * Live shell (Shell 9:54 expanded · 9:2808 collapsed · 9:3815 tablet rail · 9:4225 tablet overlay; EN twins 13:7524…).
 * Desktop: the sidebar's collapse button swaps to the rail, the rail's expand button swaps back.
 * Tablet: rail by default; expand opens the sidebar as an overlay over the scrim (scrim / Esc / collapse closes it).
 * Wave 1 moves this into the real (app) layout and remembers the choice per user.
 */
function ShellDemo({ tablet = false, crumbs }) {
  const L = useL()
  const [collapsed, setCollapsed] = React.useState(false)
  const [overlay, setOverlay] = React.useState(false)
  const [status, setStatus] = React.useState('accepting')
  const [branch, setBranch] = React.useState(DEMO_BRANCHES[0].id)
  const { resume } = useBookingsStatusActions(setStatus)
  React.useEffect(() => {
    if (!overlay) return
    const onKey = (e) => e.key === 'Escape' && setOverlay(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [overlay])
  const showRail = tablet || collapsed
  return (
    <div data-shell-demo={tablet ? 'tablet' : 'desktop'} className="relative flex h-[760px] min-w-0">
      {showRail ? (
        <PortalRail counts={DEMO_COUNTS} activeHref="/bookings" branch={branch} onBranchChange={setBranch} onExpand={() => (tablet ? setOverlay(true) : setCollapsed(false))} />
      ) : (
        <PortalSidebar counts={DEMO_COUNTS} activeHref="/bookings" branch={branch} onBranchChange={setBranch} onCollapse={() => setCollapsed(true)} />
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <PortalHeader sticky={false} crumbs={crumbs} status={status} onStatusChange={setStatus} />
        <div className="flex flex-1 flex-col gap-4 p-6">
          {status === 'paused' && <PausedBanner onResume={resume} />}
          <div className="flex-1 rounded-xl border border-dashed border-border" />
        </div>
      </div>
      {tablet && overlay && (
        <>
          <button
            type="button"
            aria-label={L({ ar: 'سكّر القائمة', en: 'Close menu' })}
            className="absolute inset-0 z-40 bg-overlay"
            onClick={() => setOverlay(false)}
          />
          <div className="absolute inset-y-0 start-0 z-50 shadow-lg">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/bookings" branch={branch} onBranchChange={setBranch} onCollapse={() => setOverlay(false)} />
          </div>
        </>
      )}
    </div>
  )
}

export function ShowcaseE() {
  const L = useL()
  const locale = useLocale()
  const tToast = useTranslations('shell.toast')
  const endSide = useEndSide()

  const [statusA, setStatusA] = React.useState('accepting')
  const [statusB, setStatusB] = React.useState('paused')
  const [branch, setBranch] = React.useState(DEMO_BRANCHES[0].id)
  const [pauseOpen, setPauseOpen] = React.useState(false)
  const [tab, setTab] = React.useState('requests')
  const { pause, resume } = useBookingsStatusActions(setStatusB)

  const crumbs = [{ label: L(D.home), href: '/' }, { label: L(D.bookings) }]
  const tabs = D.tabs.map((x) => ({ value: x.value, label: L(x.label) }))
  const naseem = { ...DEMO_PROVIDER, branch: DEMO_BRANCHES[1].name }
  const branchName = DEMO_BRANCHES.find((b) => b.id === branch)?.name ?? D.allBranches
  const noop = () => {}

  return (
    <>
      <Section id="shell-states" title="Shell states (live)" figma="Shell 9:54 · 9:2808 · 9:3815 · 9:4225 (EN 13:7524 · 13:8212 · 13:9421 · 13:9948)" code="portal-sidebar + portal-rail + portal-header · collapse / expand · tablet overlay">
        <Frame label={L({ ar: 'سطح المكتب · اضغط زر التصغير والتكبير، وطفّ الاستقبال من الهيدر', en: 'Desktop · use collapse / expand, and switch bookings off in the header' })} className="w-full">
          <ShellDemo crumbs={crumbs} />
        </Frame>
        <Frame label={L({ ar: 'تابلت 768 · الشريط، وزر التكبير يفتح القائمة فوق الصفحة', en: 'Tablet 768 · rail; expand opens the sidebar over the page' })} className="w-[768px] max-w-full">
          <ShellDemo tablet crumbs={crumbs} />
        </Frame>
      </Section>

      <Section id="portal-sidebar" title="Portal Sidebar" figma="7:5419 (RTL 7:3779 · LTR 7:4916)" code="portal/portal-sidebar.jsx · counts · hiddenModules · branch switcher · user menu">
        <div className="flex flex-wrap items-start gap-6">
          <Frame label={L({ ar: 'موسّعة 256 · الحجوزات نشطة (العدد صلب)', en: 'Expanded 256 · Bookings active (solid count)' })} className="h-[760px]">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/bookings" branch={branch} onBranchChange={setBranch} onCollapse={noop} />
          </Frame>
          <Frame label={L({ ar: 'فرع النسيم · بدون رعاية منزلية', en: 'Al Naseem branch · home care hidden' })} className="h-[760px]">
            <PortalSidebar counts={DEMO_COUNTS} activeHref="/" hiddenModules={['home-care']} provider={naseem} branch="naseem" onCollapse={noop} />
          </Frame>
        </div>
      </Section>

      <Section id="portal-rail" title="Portal Rail" figma="7:5420 (RTL 7:4282 · LTR 7:5418) · tooltip 9:3376 / 13:8813" code="portal/portal-rail.jsx · counts go to the tooltip + aria-label">
        <div className="flex flex-wrap items-start gap-10">
          <Frame label={L({ ar: 'مطوية 64 · مرّر على أي أيقونة', en: 'Collapsed 64 · hover any icon' })} className="h-[760px] w-fit">
            <PortalRail counts={DEMO_COUNTS} activeHref="/bookings" branch={branch} onBranchChange={setBranch} onExpand={noop} />
          </Frame>
          <Demo label={L({ ar: 'تلميح العنصر مع العدد (مفتوح دايم هنا)', en: 'Item tooltip with count (pinned open here)' })}>
            <Tooltip open>
              <TooltipTrigger asChild>
                <span className={railItemClass} aria-label={L(D.homeCareTip)}>
                  <Icon name="routing-2" size={20} />
                </span>
              </TooltipTrigger>
              <TooltipContent side={endSide}>{L(D.homeCareTip)}</TooltipContent>
            </Tooltip>
          </Demo>
        </div>
      </Section>

      <Section id="portal-header" title="Portal Header" figma="8:1267 (Accepting 8:1022 / 8:1194 · Paused 8:1094 / 8:1266)" code="portal/portal-header.jsx · status · onStatusChange">
        <Frame label={L({ ar: 'تستقبل حجوزات · إطفاء الزر يفتح نافذة الإيقاف', en: 'Accepting · switching off opens the pause dialog' })}>
          <PortalHeader sticky={false} crumbs={crumbs} status={statusA} onStatusChange={setStatusA} />
        </Frame>
        <Frame label={L({ ar: 'الحجوزات موقّفة · تشغيل الزر يرجّع الاستقبال على طول', en: 'Paused · switching on resumes at once' })}>
          <PortalHeader sticky={false} crumbs={crumbs} status={statusB} onStatusChange={setStatusB} />
        </Frame>
        <Demo label={L({ ar: 'الحبّة لحالها', en: 'Pill on its own' })}>
          <BookingsStatusPill status="accepting" />
          <BookingsStatusPill status="paused" />
        </Demo>
      </Section>

      <Section id="paused-banner" title="Paused banner" figma="11:2092 / 13:10917 (13:10922)" code="portal/paused-banner.jsx · onResume">
        <PausedBanner onResume={resume} />
      </Section>

      <Section id="pause-dialog" title="Pause bookings dialog" figma="11:2781 / 13:11528" code="portal/pause-dialog.jsx · Bottom Sheet below md">
        <Demo>
          <Button variant="outline" onClick={() => setPauseOpen(true)}>
            <Icon name="pause" size={16} />
            {L({ ar: 'افتح نافذة الإيقاف', en: 'Open the pause dialog' })}
          </Button>
          <PauseDialog open={pauseOpen} onOpenChange={setPauseOpen} onConfirm={pause} />
        </Demo>
      </Section>

      <Section id="branch-switcher" title="Branch switcher" figma="12:2528 / 13:11586" code="portal/branch-switcher.jsx · Dropdown Menu · Bottom Sheet below md">
        <Demo label={L({ ar: 'من اسم المزوّد', en: 'From the provider name' })}>
          <div className="w-60 rounded-xl border border-sidebar-border bg-sidebar p-2">
            <BranchSwitcher
              value={branch}
              onValueChange={setBranch}
              trigger={
                <button
                  type="button"
                  className="flex w-full items-center gap-2 rounded-md p-1 text-start outline-none hover:bg-sidebar-accent/60 focus-visible:ring-[3px] focus-visible:ring-sidebar-ring/50"
                >
                  <ProviderTile />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate type-label-sm text-foreground">{L(DEMO_PROVIDER.name)}</span>
                    <span className="truncate type-caption text-muted-foreground">{L(branchName)}</span>
                  </span>
                </button>
              }
            />
          </div>
        </Demo>
      </Section>

      <Section id="user-menu" title="User menu" figma="12:2529 / 13:11677" code="portal/user-menu.jsx · Logout lives here">
        <Demo label={L({ ar: 'من صورة الحساب', en: 'From the avatar' })}>
          <UserMenu
            align="start"
            onLogout={noop}
            trigger={
              <button type="button" aria-label={L(DEMO_USER.name)} className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
                <Avatar size="sm">
                  <AvatarFallback>{L(DEMO_USER.initials)}</AvatarFallback>
                </Avatar>
              </button>
            }
          />
        </Demo>
      </Section>

      <Section id="status-toasts" title="Bookings status toasts" figma="12:2530 / 13:11765 · 12:2531 / 13:11781" code="notify.warning · notify.success (useBookingsStatusActions)">
        <Demo className="items-start">
          <ToastCard tone="warning" title={tToast('paused')} description={tToast('pausedDesc')} />
          <ToastCard tone="success" title={tToast('resumed')} description={tToast('resumedDesc')} />
        </Demo>
        <Demo>
          <Button variant="outline" onClick={() => pause('manual')}>
            {L({ ar: 'جرّب توست الإيقاف', en: 'Try the paused toast' })}
          </Button>
          <Button variant="outline" onClick={resume}>
            {L({ ar: 'جرّب توست الرجوع', en: 'Try the resumed toast' })}
          </Button>
        </Demo>
      </Section>

      <Section id="page-top" title="Page top · TabsRow · ActionsRow · GreetingRow" figma="17:6129 / 33:11387 · 768 17:6451 · 64:26474 / 61:6721" code="portal/page-top.jsx · below 1024 only the round primary">
        <Demo label={L({ ar: 'تبويبات + 3 أزرار (تصدير · ثانوي · أساسي)', en: 'Tabs + 3 actions (export · secondary · primary)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <TabsRow
              tabs={tabs}
              value={tab}
              onValueChange={setTab}
              label={L(D.bookings)}
              actions={{
                export: { label: L(D.export) },
                secondary: { label: L(D.checkIn), icon: 'tick-circle' },
                primary: { label: L(D.newBooking), icon: 'add' },
              }}
            />
          </div>
        </Demo>
        <Demo label={L({ ar: 'تبويبات + تصدير + أساسي (الحجوزات › الطلبات الجديدة)', en: 'Tabs + export + primary (Bookings › New requests)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <TabsRow
              tabs={tabs}
              value={tab}
              onValueChange={setTab}
              label={L(D.bookings)}
              actions={{ export: { label: L(D.export) }, primary: { label: L(D.newBooking), icon: 'add' } }}
            />
          </div>
        </Demo>
        <Demo label={L({ ar: 'أزرار بس (صفحة بدون تبويبات)', en: 'Actions only (page without tabs)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <ActionsRow actions={{ export: { label: L(D.export) }, primary: { label: L(D.newBooking), icon: 'add' } }} />
          </div>
        </Demo>
        <Demo label={L({ ar: 'سطر الترحيب (الرئيسية بس)', en: 'Greeting row (Dashboard only)' })} className="block">
          <div className="rounded-xl bg-background p-6">
            <GreetingRow
              title={L(D.greeting)}
              caption={
                locale === 'ar' ? (
                  <>
                    الأحد 4 رجب 1448 · <bdi dir="ltr">13 Dec 2026</bdi> · فرع العزيزية
                  </>
                ) : (
                  'Sunday 4 Rajab 1448 · 13 Dec 2026 · Al Aziziyah branch'
                )
              }
              actions={{
                secondary: { label: L(D.newBooking), icon: 'add' },
                primary: { label: L(D.checkIn), icon: 'tick-circle' },
              }}
            />
          </div>
        </Demo>
      </Section>
    </>
  )
}
