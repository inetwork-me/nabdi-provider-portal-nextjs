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
    { v: 'products', l: L({ ar: 'المنتجات', en: 'Products' }) },
    { v: 'batches', l: L({ ar: 'التشغيلات', en: 'Batches' }) },
    { v: 'expiry', l: L({ ar: 'قرب الانتهاء', en: 'Near expiry' }) },
    { v: 'moves', l: L({ ar: 'الحركات', en: 'Movements' }) },
  ]
  const pills = [
    { v: 'all', l: L({ ar: 'الكل', en: 'All' }), c: 18 },
    { v: 'list', l: L({ ar: 'إدراج', en: 'List' }), c: 6 },
    { v: 'reorder', l: L({ ar: 'إعادة طلب', en: 'Reorder' }), c: 4 },
    { v: 'expiry', l: L({ ar: 'قرب الانتهاء', en: 'Near expiry' }), c: 8 },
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
              {L({ ar: '128 منتج في 3 فروع', en: '128 products across 3 branches' })}
            </TabsContent>
          </Tabs>
        </div>
      </Demo>
      <Demo label="Segmented · lg · icon + count · disabled">
        <div className="min-w-0 max-w-full rounded-xl bg-background p-4">
          <Tabs defaultValue="mine">
            <TabsList size="lg">
              <TabsTrigger value="mine" icon="clipboard-text" count={9}>
                {L({ ar: 'طلباتي', en: 'My RFQs' })}
              </TabsTrigger>
              <TabsTrigger value="in" icon="direct-send" count={12}>
                {L({ ar: 'الطلبات الواردة', en: 'Incoming' })}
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
  const labels = { stock: L({ ar: 'متوفر', en: 'In stock' }), branch: L({ ar: 'فرع النخيل', en: 'Al Nakheel' }) }
  return (
    <Section id="filter-chip" title={L({ ar: 'شريحة الفلتر', en: 'Filter Chip' })} figma="12:318" code="nabdi/filter-chip.jsx">
      <Demo label="Selected = No / Yes (toggle)">
        <FilterChip selected={a} onSelectedChange={setA}>
          {L({ ar: 'قفازات', en: 'Gloves' })}
        </FilterChip>
        <FilterChip selected={b} onSelectedChange={setB}>
          {L({ ar: 'شاش', en: 'Gauze' })}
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
    { v: 'default', t: { ar: 'تنبيه', en: 'Heads up' }, d: { ar: 'تقدر تعدّل الكمية قبل ما يقبل المزوّد الطلب.', en: 'You can change the quantity until the provider accepts the order.' } },
    { v: 'info', t: { ar: 'اختيار المساعد', en: "Assistant's pick" }, d: { ar: 'أقل إجمالي مع الضريبة، وأقل من آخر شراء بـ 792 ر.س.', en: 'Lowest total with VAT, SAR 792 under the last purchase.' } },
    { v: 'success', t: { ar: 'انشحن الطلب', en: 'Order shipped' }, d: { ar: 'المشتري بيوصله رقم الشحنة برسالة وواتساب وإيميل.', en: 'The buyer gets the shipment number by SMS, WhatsApp and email.' } },
    { v: 'warning', t: { ar: 'المنتجات تتقفل بعد الإرسال', en: 'Products are locked after sending' }, d: { ar: 'راجع الكميات قبل ما ترسل الطلب.', en: 'Check the quantities before you send the RFQ.' } },
    { v: 'destructive', t: { ar: 'ما قدرنا نحمّل المخزون', en: "We couldn't load your stock" }, d: { ar: 'تأكد من الاتصال وجرّب مرة ثانية.', en: 'Check your connection and try again.' }, a: true },
    { v: 'offer', t: { ar: 'عرض قرب الانتهاء', en: 'Near-expiry deal' }, d: { ar: 'خصم 20% على الشاش المعقم لين نهاية الشهر.', en: '20% off sterile gauze until the end of the month.' } },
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
    success: { t: { ar: 'انعرضت 380 علبة في السوق', en: '380 boxes are now listed' }, d: { ar: 'مناديل كحول بسعر 17.50 ر.س للعلبة.', en: 'Alcohol swabs at SAR 17.50 a box.' }, a: { ar: 'شوف العرض', en: 'View listing' } },
    info: { t: { ar: 'وصلك عرض جديد', en: 'New offer received' }, d: { ar: 'مستودع الخليج الطبي قدّم عرض على طلبك.', en: 'Gulf Medical Depot sent an offer on your RFQ.' }, a: { ar: 'قارن', en: 'Compare' } },
    warning: { t: { ar: 'الطلب فوق حد الاعتماد', en: 'Order is over the approval limit' }, d: { ar: 'يحتاج موافقة المدير المالي.', en: "It needs the finance manager's approval." }, a: { ar: 'عرض', en: 'View' } },
    error: { t: { ar: 'ما قدرنا نرسل الطلب', en: "We couldn't send the RFQ" }, d: { ar: 'تأكد من الاتصال وجرّب مرة ثانية.', en: 'Check your connection and try again.' }, a: { ar: 'جرّب', en: 'Retry' } },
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
            icon="bag-2"
            title={L({ ar: 'ما وصلك طلب جديد', en: 'No new orders yet' })}
            description={L({ ar: 'أول ما يطلب منك أحد بيوصلك إشعار هنا.', en: "You'll get a notification here as soon as someone orders." })}
            action={<Button>{L({ ar: 'شوف عروضي', en: 'See my listings' })}</Button>}
          />
        </div>
        <div className="rounded-xl border border-border bg-card">
          <Empty
            icon="search-normal-1"
            title={L({ ar: 'ما لقينا «قفازات لاتكس XL»', en: 'No results for “Latex gloves XL”' })}
            description={L({ ar: 'اطلب أسعار من المزوّدين ونرسلك العروض.', en: 'Ask providers for prices and we’ll send you the offers.' })}
            action={<Button variant="outline">{L({ ar: 'اطلب أسعار', en: 'Request prices' })}</Button>}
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
            <CardTitle>{L({ ar: 'المزوّد', en: 'Provider' })}</CardTitle>
            <CardDescription>{L({ ar: 'شركة الواحة للتوريدات', en: 'Al Waha Supplies Co.' })}</CardDescription>
            <CardAction>
              <Button variant="outline" size="sm">
                {L({ ar: 'راسل المزوّد', en: 'Message' })}
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="type-body-sm text-muted-foreground">
            {L({ ar: '★ 4.7 · 312 طلب مكتمل · يوصل خلال يومين', en: '★ 4.7 · 312 orders fulfilled · delivers in 2 days' })}
          </CardContent>
          <CardFooter>
            <ActionGroup>
              <Button variant="outline">{L({ ar: 'اطبع', en: 'Print' })}</Button>
              <Button>{L({ ar: 'استلم الشحنة', en: 'Receive shipment' })}</Button>
            </ActionGroup>
          </CardFooter>
        </Card>
        <Card className="gap-4">
          <CardHeader>
            <CardTitle>{L({ ar: 'التوصيل والدفع', en: 'Delivery & payment' })}</CardTitle>
            <CardDescription>{L({ ar: 'فرع النخيل · آجل 30 يوم', en: 'Al Nakheel branch · 30-day terms' })}</CardDescription>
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
    { q: { ar: 'كيف أطلب تسعير من أكثر من مزوّد؟', en: 'How do I ask several providers for prices?' }, a: { ar: 'من «طلبات التسعير» اضغط «طلب جديد»، أضف المنتجات واختر السوق كله أو مزوّدين معيّنين.', en: 'In RFQ, tap “New RFQ”, add the products and choose the whole market or chosen providers.' } },
    { q: { ar: 'وش يعني «تنباع أول»؟', en: 'What does “Sell first” mean?' }, a: { ar: 'التشغيلة اللي تنتهي أول تنباع أول (FEFO) عشان ما تخسر بضاعة.', en: 'The batch that expires first is sold first (FEFO), so you lose less stock.' } },
    { q: { ar: 'متى ينحسب حد الاعتماد؟', en: 'When does the approval limit apply?' }, a: { ar: 'أي أمر شراء فوق 20,000 ر.س يحتاج موافقة المدير المالي.', en: 'Any purchase order over SAR 20,000 needs the finance manager’s approval.' } },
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
    { qty: 120, exp: '03/1449', id: 'B-2609-0233' },
    { qty: 60, exp: '05/1449', id: 'B-2609-0251' },
    { qty: 380, exp: '11/1449', id: 'B-2611-0457' },
  ]
  const line = (x) => (
    <>
      {L({ ar: `${x.qty} علبة · تنتهي `, en: `${x.qty} boxes · exp. ` })}
      <bdi dir="ltr">{x.exp}</bdi> · <bdi dir="ltr">{x.id}</bdi>
    </>
  )
  return (
    <Section id="collapsible" title={L({ ar: 'القسم القابل للطي', en: 'Collapsible' })} figma="22:250" code="ui/collapsible.jsx">
      <div className="grid gap-6 md:grid-cols-2">
        {[false, true].map((open) => (
          <Collapsible key={String(open)} defaultOpen={open}>
            <div className="flex items-center justify-between gap-4">
              <span className="type-label-sm text-foreground">{L({ ar: 'تشغيلات المنتج · 3', en: 'Product batches · 3' })}</span>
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
