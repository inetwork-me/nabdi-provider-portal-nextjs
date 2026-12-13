'use client'

import { useState } from 'react'
import { Section, Demo, useL } from './kit'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { FilterChip } from '@/components/nabdi/filter-chip'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { ToastCard } from '@/components/ui/sonner'
import { notify } from '@/components/nabdi/notify'
import { Empty } from '@/components/ui/empty'
import { Progress } from '@/components/ui/progress'
import { Skeleton, SkeletonCard, SkeletonLines } from '@/components/ui/skeleton'
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter } from '@/components/ui/card'
import { ActionGroup } from '@/components/nabdi/page-header'
import { Avatar } from '@/components/ui/avatar'
import { Separator } from '@/components/ui/separator'
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '@/components/ui/accordion'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'

export function TabsSection() {
  const L = useL()
  const tabs = [
    { v: 'products', l: L({ ar: 'الطلبات', en: 'Requests' }) },
    { v: 'batches', l: L({ ar: 'اليوم', en: 'Today' }) },
    { v: 'expiry', l: L({ ar: 'التقويم', en: 'Calendar' }) },
    { v: 'moves', l: L({ ar: 'الحالات', en: 'Cases' }) },
  ]
  const pills = [
    { v: 'all', l: L({ ar: 'الكل', en: 'All' }), c: 18 },
    { v: 'list', l: L({ ar: 'مؤكد', en: 'Confirmed' }), c: 6 },
    { v: 'reorder', l: L({ ar: 'بانتظار الرد', en: 'Awaiting reply' }), c: 4 },
    { v: 'expiry', l: L({ ar: 'ملغي', en: 'Cancelled' }), c: 8 },
  ]
  return (
    <Section id="tabs" title={L({ ar: 'التبويبات', en: 'Tabs' })} figma="12:237 · 12:110" code="ui/tabs.jsx">
      <Demo label="Segmented · default (glass) — max 4">
        <div className="min-w-0 max-w-full rounded-xl bg-background p-4">
          <Tabs defaultValue="products">
            <TabsList>
              {tabs.map((t) => (
                <TabsTrigger key={t.v} value={t.v}>
                  {t.l}
                </TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="products" className="type-body-sm text-muted-foreground">
              {L({ ar: '4 طلبات حجز جديدة في 3 فروع', en: '4 new booking requests across 3 branches' })}
            </TabsContent>
          </Tabs>
        </div>
      </Demo>
      <Demo label="Segmented · lg · icon + count · disabled">
        <div className="min-w-0 max-w-full rounded-xl bg-background p-4">
          <Tabs defaultValue="mine">
            <TabsList size="lg">
              <TabsTrigger value="mine" icon="clipboard-text" count={9}>
                {L({ ar: 'حجوزات نبضي', en: 'Nabdi bookings' })}
              </TabsTrigger>
              <TabsTrigger value="in" icon="direct-send" count={12}>
                {L({ ar: 'الحضوري', en: 'Walk-ins' })}
              </TabsTrigger>
              <TabsTrigger value="old" disabled>
                {L({ ar: 'المؤرشفة', en: 'Archived' })}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </Demo>
      <Demo label="Pill (filter pills) · count">
        <Tabs defaultValue="all">
          <TabsList variant="pill">
            {pills.map((t) => (
              <TabsTrigger key={t.v} value={t.v} count={t.c}>
                {t.l}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Demo>
      <Demo label="Underline (module tabs)" className="block">
        <Tabs defaultValue="products">
          <TabsList variant="underline">
            {tabs.slice(0, 3).map((t) => (
              <TabsTrigger key={t.v} value={t.v}>
                {t.l}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </Demo>
    </Section>
  )
}

export function FilterChipSection() {
  const L = useL()
  const [a, setA] = useState(false)
  const [b, setB] = useState(true)
  const [applied, setApplied] = useState(['stock', 'branch'])
  const labels = { stock: L({ ar: 'مؤكد', en: 'Confirmed' }), branch: L({ ar: 'فرع العزيزية', en: 'Al Aziziyah' }) }
  return (
    <Section id="filter-chip" title={L({ ar: 'شريحة الفلتر', en: 'Filter Chip' })} figma="12:318" code="nabdi/filter-chip.jsx">
      <Demo label="Selected = No / Yes (toggle)">
        <FilterChip selected={a} onSelectedChange={setA}>
          {L({ ar: 'العظام', en: 'Orthopaedics' })}
        </FilterChip>
        <FilterChip selected={b} onSelectedChange={setB}>
          {L({ ar: 'الجلدية', en: 'Dermatology' })}
        </FilterChip>
      </Demo>
      <Demo label="Selected + remove (Filter Bar active row)">
        {applied.map((k) => (
          <FilterChip
            key={k}
            selected
            onRemove={() => setApplied((s) => s.filter((x) => x !== k))}
            removeLabel={L({ ar: `شيل الفلتر: ${labels[k]}`, en: `Remove filter: ${labels[k]}` })}
          >
            {labels[k]}
          </FilterChip>
        ))}
        {applied.length < 2 && (
          <Button variant="outline" size="sm" onClick={() => setApplied(['stock', 'branch'])}>
            {L({ ar: 'رجّعها', en: 'Reset' })}
          </Button>
        )}
      </Demo>
    </Section>
  )
}

export function AlertSection() {
  const L = useL()
  const items = [
    { v: 'default', t: { ar: 'تنبيه', en: 'Heads up' }, d: { ar: 'تقدر تعدّل الخطة قبل ما يوافق عليها المريض.', en: 'You can change the plan until the patient approves it.' } },
    { v: 'info', t: { ar: 'التسوية الأسبوعية', en: 'Weekly settlement' }, d: { ar: 'المبلغ يوصل حسابك كل أحد بعد خصم عمولة نبضي.', en: 'The amount reaches your account every Sunday after the Nabdi commission.' } },
    { v: 'success', t: { ar: 'انرسلت الخطة', en: 'Plan sent' }, d: { ar: 'المريض بيوصله رابط الخطة برسالة وواتساب وإيميل.', en: 'The patient gets the plan link by SMS, WhatsApp and email.' } },
    { v: 'warning', t: { ar: 'الخطة تتقفل بعد الإرسال', en: 'The plan is locked after sending' }, d: { ar: 'راجع الأسعار قبل ما ترسل الخطة.', en: 'Check the prices before you send the plan.' } },
    { v: 'destructive', t: { ar: 'ما قدرنا نحمّل الحجوزات', en: "We couldn't load your bookings" }, d: { ar: 'تأكد من الاتصال وجرّب مرة ثانية.', en: 'Check your connection and try again.' }, a: true },
  ]
  return (
    <Section id="alert" title={L({ ar: 'التنبيه', en: 'Alert' })} figma="13:74" code="ui/alert.jsx">
      <div className="grid gap-3 md:grid-cols-2">
        {items.map((i) => (
          <Alert
            key={i.v}
            variant={i.v}
            action={
              i.a ? (
                <Button variant="outline" size="sm">
                  {L({ ar: 'حاول مرة ثانية', en: 'Try again' })}
                </Button>
              ) : undefined
            }
          >
            <AlertTitle>{L(i.t)}</AlertTitle>
            <AlertDescription>{L(i.d)}</AlertDescription>
          </Alert>
        ))}
      </div>
    </Section>
  )
}

export function ToastSection() {
  const L = useL()
  const toasts = {
    success: { t: { ar: 'انقبل الحجز', en: 'Booking accepted' }, d: { ar: 'المريض بيوصله تأكيد برسالة وواتساب.', en: 'The patient gets a confirmation by SMS and WhatsApp.' }, a: { ar: 'افتح الحجز', en: 'Open booking' } },
    info: { t: { ar: 'وصلك حجز جديد', en: 'New booking received' }, d: { ar: 'محمد القحطاني حجز متابعة عظام مع د. خالد.', en: 'Mohammed Al-Qahtani booked an orthopaedic follow-up with Dr. Khalid.' }, a: { ar: 'ردّ', en: 'Reply' } },
    warning: { t: { ar: 'المهلة قربت تخلص', en: 'The reply window is closing' }, d: { ar: 'ردّ على الطلب قبل ما تخلص المهلة.', en: 'Reply to the request before the window closes.' }, a: { ar: 'عرض', en: 'View' } },
    error: { t: { ar: 'ما قدرنا نرسل الخطة', en: "We couldn't send the plan" }, d: { ar: 'تأكد من الاتصال وجرّب مرة ثانية.', en: 'Check your connection and try again.' }, a: { ar: 'جرّب', en: 'Retry' } },
  }
  const fire = (tone) => {
    const x = toasts[tone]
    notify[tone](L(x.t), { description: L(x.d), action: { label: L(x.a), onClick: () => {} } })
  }
  return (
    <Section id="toast" title={L({ ar: 'الإشعار المنبثق', en: 'Toast' })} figma="13:209" code="ui/sonner.jsx · nabdi/notify.js">
      <div className="grid gap-3 md:grid-cols-2">
        {Object.entries(toasts).map(([tone, x]) => (
          <ToastCard
            key={tone}
            tone={tone}
            title={L(x.t)}
            description={L(x.d)}
            action={{ label: L(x.a) }}
            onDismiss={tone === 'error' ? () => {} : undefined}
            dismissLabel={L({ ar: 'سكّر', en: 'Dismiss' })}
          />
        ))}
      </div>
      <Demo label="notify.success / info / warning / error — 5 s; errors stay">
        {Object.keys(toasts).map((tone) => (
          <Button key={tone} variant="outline" size="sm" onClick={() => fire(tone)}>
            notify.{tone}
          </Button>
        ))}
      </Demo>
    </Section>
  )
}

export function EmptySection() {
  const L = useL()
  return (
    <Section id="empty" title={L({ ar: 'الحالة الفاضية', en: 'Empty' })} figma="13:291" code="ui/empty.jsx">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card">
          <Empty
            icon="calendar-2"
            title={L({ ar: 'ما وصلك طلب حجز جديد', en: 'No new booking requests yet' })}
            description={L({ ar: 'أول ما يحجز عندك أحد بيوصلك إشعار هنا.', en: "You'll get a notification here as soon as someone books." })}
            action={<Button>{L({ ar: 'شوف التقويم', en: 'See the calendar' })}</Button>}
          />
        </div>
        <div className="rounded-xl border border-border bg-card">
          <Empty
            icon="search-normal-1"
            title={L({ ar: 'ما لقينا «NB-99999»', en: 'No results for “NB-99999”' })}
            description={L({ ar: 'تأكد من رقم الحجز أو دوّر باسم المريض.', en: 'Check the booking number or search by patient name.' })}
            action={<Button variant="outline">{L({ ar: 'امسح البحث', en: 'Clear search' })}</Button>}
          />
        </div>
      </div>
    </Section>
  )
}

export function ProgressSection() {
  const L = useL()
  return (
    <Section id="progress" title={L({ ar: 'شريط التقدم', en: 'Progress' })} figma="13:230" code="ui/progress.jsx">
      <div className="grid max-w-md gap-4">
        {[25, 60, 100].map((v) => (
          <div key={v} className="flex flex-col gap-1.5">
            <div className="flex justify-between type-body-sm text-muted-foreground">
              <span>{L({ ar: 'إعداد الحساب', en: 'Account setup' })}</span>
              <bdi dir="ltr">{v}%</bdi>
            </div>
            <Progress value={v} aria-label={L({ ar: 'إعداد الحساب', en: 'Account setup' })} />
          </div>
        ))}
      </div>
    </Section>
  )
}

export function SkeletonSection() {
  const L = useL()
  return (
    <Section id="skeleton" title={L({ ar: 'هيكل التحميل', en: 'Skeleton' })} figma="13:256" code="ui/skeleton.jsx">
      <Demo label="Type = Card (logical start)">
        <div className="grid w-full gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <SkeletonCard key={i} label={L({ ar: 'جاري التحميل', en: 'Loading' })} />
          ))}
        </div>
      </Demo>
      <Demo label="Type = Line · block">
        <SkeletonLines className="w-60" />
        <Skeleton className="size-10 rounded-full" />
      </Demo>
    </Section>
  )
}

export function CardSection() {
  const L = useL()
  return (
    <Section id="card" title={L({ ar: 'البطاقة', en: 'Card' })} figma="14:146" code="ui/card.jsx">
      <div className="grid items-stretch gap-4 md:grid-cols-2">
        <Card className="gap-4">
          <CardHeader>
            <CardTitle>{L({ ar: 'الطبيب', en: 'Doctor' })}</CardTitle>
            <CardDescription>{L({ ar: 'د. خالد · استشاري عظام', en: 'Dr. Khalid · Consultant orthopaedic surgeon' })}</CardDescription>
            <CardAction>
              <Button variant="outline" size="sm">
                {L({ ar: 'الجدول', en: 'Schedule' })}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="type-body-sm text-muted-foreground">
            {L({ ar: '4.8 · 312 تقييم · 14 حجز اليوم', en: '4.8 · 312 reviews · 14 bookings today' })}
          </CardContent>
          <CardFooter>
            <ActionGroup>
              <Button variant="outline">{L({ ar: 'اطبع', en: 'Print' })}</Button>
              <Button>{L({ ar: 'احجز موعد', en: 'Book appointment' })}</Button>
            </ActionGroup>
          </CardFooter>
        </Card>
        <Card className="gap-4">
          <CardHeader>
            <CardTitle>{L({ ar: 'التسوية والدفع', en: 'Settlement & payment' })}</CardTitle>
            <CardDescription>{L({ ar: 'فرع العزيزية · تسوية أسبوعية', en: 'Al Aziziyah branch · weekly settlement' })}</CardDescription>
          </CardHeader>
          <CardContent className="type-body-sm text-muted-foreground">
            {L({ ar: 'الفوتر يبقى تحت حتى لو المحتوى أقصر — البطاقات في الصف نفس الطول.', en: 'The footer stays at the bottom even when content is shorter — cards in a row are the same height.' })}
          </CardContent>
          <CardFooter>
            <Button variant="link" className="px-0">
              {L({ ar: 'شوف التفاصيل', en: 'See details' })}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Section>
  )
}

export function AvatarSection() {
  const L = useL()
  const ini = L({ ar: 'رع', en: 'RO' })
  return (
    <Section id="avatar" title={L({ ar: 'الصورة الرمزية', en: 'Avatar' })} figma="14:42" code="ui/avatar.jsx">
      <Demo label="Initials · xs 24 · sm 32 · default 40 · lg 56 · xl 80">
        {['xs', 'sm', 'default', 'lg', 'xl'].map((s) => (
          <Avatar key={s} size={s} initials={ini} aria-label={L({ ar: 'ريم العتيبي', en: 'Reem Al Otaibi' })} />
        ))}
      </Demo>
    </Section>
  )
}

export function SeparatorSection() {
  const L = useL()
  return (
    <Section id="separator" title={L({ ar: 'الفاصل', en: 'Separator' })} figma="14:149" code="ui/separator.jsx">
      <div className="flex max-w-md flex-col gap-3 type-body-sm">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{L({ ar: 'المجموع قبل الضريبة', en: 'Subtotal before VAT' })}</span>
          <bdi className="type-label-sm">{L({ ar: '7,350.00 ر.س', en: 'SAR 7,350.00' })}</bdi>
        </div>
        <Separator />
        <div className="flex h-5 items-center gap-3 text-muted-foreground">
          <span>{L({ ar: 'آجل 30 يوم', en: '30-day terms' })}</span>
          <Separator orientation="vertical" />
          <span>{L({ ar: 'سائق خاص', en: 'Own driver' })}</span>
        </div>
      </div>
    </Section>
  )
}

export function TooltipSection() {
  const L = useL()
  return (
    <Section id="tooltip" title={L({ ar: 'التلميح', en: 'Tooltip' })} figma="14:158" code="ui/tooltip.jsx">
      <Demo label="Icon-only button: aria-label + tooltip (static open + hover)" className="gap-10 pt-10">
        <Tooltip open>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={L({ ar: 'الإشعارات', en: 'Notifications' })}>
              <Icon name="notification" size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{L({ ar: 'الإشعارات', en: 'Notifications' })}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon" aria-label={L({ ar: 'صدّر', en: 'Export' })}>
              <Icon name="export" size={16} />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{L({ ar: 'صدّر', en: 'Export' })}</TooltipContent>
        </Tooltip>
      </Demo>
    </Section>
  )
}

export function AccordionSection() {
  const L = useL()
  const qa = [
    { q: { ar: 'متى توصلني فلوس الحجوزات؟', en: 'When do I get paid for bookings?' }, a: { ar: 'كل أحد تنحوّل التسوية الأسبوعية لحسابك بعد خصم عمولة نبضي 10% ورسوم الدفع 2.5%.', en: 'Every Sunday the weekly settlement is paid to your account after the 10% Nabdi commission and the 2.5% payment fee.' } },
    { q: { ar: 'وش يصير لو ما رديت على الطلب؟', en: "What happens if I don't reply to a request?" }, a: { ar: 'إذا خلصت المهلة ينلغي الطلب تلقائي ويوصل المريض إشعار.', en: 'When the window closes the request is cancelled automatically and the patient is told.' } },
    { q: { ar: 'كيف أوقف الحجوزات لفرع معيّن؟', en: 'How do I pause bookings for one branch?' }, a: { ar: 'من «بيانات المنشأة» › «الفروع» وقّف الحجوزات للفرع اللي تبيه.', en: 'In Facility settings › Branches, pause bookings for the branch you want.' } },
  ]
  return (
    <Section id="accordion" title={L({ ar: 'الأكورديون', en: 'Accordion' })} figma="22:195 · 22:148" code="ui/accordion.jsx">
      <Accordion type="single" collapsible defaultValue="q0" className="max-w-2xl">
        {qa.map((x, i) => (
          <AccordionItem key={i} value={`q${i}`}>
            <AccordionTrigger>{L(x.q)}</AccordionTrigger>
            <AccordionContent>{L(x.a)}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </Section>
  )
}

function CollRow({ children }) {
  return <div className="rounded-md border border-border bg-card px-4 py-2.5 type-body-sm text-foreground">{children}</div>
}

export function CollapsibleSection() {
  const L = useL()
  const items = [
    { n: 5, time: '10:30', id: 'NB-48213' },
    { n: 6, time: '11:00', id: 'NB-48217' },
    { n: 7, time: '12:30', id: 'NB-48220' },
  ]
  const line = (x) => (
    <>
      {L({ ar: `الجلسة ${x.n} · `, en: `Session ${x.n} · ` })}
      <bdi dir="ltr">{x.time}</bdi> · <bdi dir="ltr">{x.id}</bdi>
    </>
  )
  return (
    <Section id="collapsible" title={L({ ar: 'القسم القابل للطي', en: 'Collapsible' })} figma="22:250" code="ui/collapsible.jsx">
      <div className="grid gap-6 md:grid-cols-2">
        {[false, true].map((open) => (
          <Collapsible key={String(open)} defaultOpen={open}>
            <div className="flex items-center justify-between gap-4">
              <span className="type-label-sm text-foreground">{L({ ar: 'جلسات الخطة · 3', en: 'Plan sessions · 3' })}</span>
              <CollapsibleTrigger asChild>
                <Button variant="outline" size="icon-sm" aria-label={L({ ar: 'اعرض الكل', en: 'Show all' })}>
                  <Icon name="arrow-swap-vertical" size={16} />
                </Button>
              </CollapsibleTrigger>
            </div>
            <CollRow>{line(items[0])}</CollRow>
            <CollapsibleContent>
              <CollRow>{line(items[1])}</CollRow>
              <CollRow>{line(items[2])}</CollRow>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    </Section>
  )
}
