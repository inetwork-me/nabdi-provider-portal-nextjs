'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { Section, Demo, useL } from './kit'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DataTable, TwoLine } from '@/components/nabdi/data-table'
import { Pager } from '@/components/nabdi/pager'
import { StatCard } from '@/components/nabdi/stat-card'
import { ChartCard } from '@/components/nabdi/chart-card'
import { Stepper } from '@/components/nabdi/stepper'
import { PageHeader } from '@/components/nabdi/page-header'
import { formatMoney, sar } from '@/lib/money'
import { gregorianMonthName } from '@/lib/dates'

// Portal demo bookings (Taiba Hospital, Al Aziziyah branch, today 4 Rajab 1448). Showcase sample copy only.
const BOOKINGS = [
  { id: 'NB-48213', name: { ar: 'محمد القحطاني', en: 'Mohammed Al-Qahtani' }, service: { ar: 'متابعة عظام', en: 'Orthopaedic follow-up' }, doctor: { ar: 'د. خالد', en: 'Dr. Khalid' }, time: { ar: '10:30 ص', en: '10:30 AM' }, status: 'confirmed', total: sar(150) },
  { id: 'NB-48217', name: { ar: 'هيا المطيري', en: 'Haya Al-Mutairi' }, service: { ar: 'كشف جلدية', en: 'Dermatology consultation' }, doctor: { ar: 'د. ريم', en: 'Dr. Rim' }, time: { ar: '11:00 ص', en: '11:00 AM' }, status: 'pending', total: sar(250) },
  { id: 'NB-48220', name: { ar: 'عبدالرحمن العتيبي', en: 'Abdulrahman Al-Otaibi' }, service: { ar: 'جلسة علاج طبيعي', en: 'Physiotherapy session' }, doctor: { ar: 'د. خالد', en: 'Dr. Khalid' }, time: { ar: '12:30 م', en: '12:30 PM' }, status: 'arrived', total: sar(180) },
  { id: 'NB-48224', name: { ar: 'منيرة الغامدي', en: 'Munira Al-Ghamdi' }, service: { ar: 'كشف أطفال', en: 'Pediatrics consultation' }, doctor: { ar: 'د. ريم', en: 'Dr. Rim' }, time: { ar: '4:00 م', en: '4:00 PM' }, status: 'cancelled', total: sar(200) },
  { id: 'NB-48231', name: { ar: 'نواف الشهري', en: 'Nawaf Al-Shehri' }, service: { ar: 'متابعة عظام', en: 'Orthopaedic follow-up' }, doctor: { ar: 'د. خالد', en: 'Dr. Khalid' }, time: { ar: '5:30 م', en: '5:30 PM' }, status: 'confirmed', total: sar(150) },
]
const STATUS = {
  confirmed: { v: 'success', l: { ar: 'مؤكد', en: 'Confirmed' } },
  pending: { v: 'warning', l: { ar: 'بانتظار الرد', en: 'Awaiting reply' } },
  arrived: { v: 'info', l: { ar: 'حضر', en: 'Arrived' } },
  cancelled: { v: 'destructive', l: { ar: 'ملغي', en: 'Cancelled' } },
}

export function TableSection() {
  const L = useL()
  const locale = useLocale()
  const [sel, setSel] = useState(new Set(['NB-48217']))
  const toggle = (id) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const all = sel.size === BOOKINGS.length
  const columns = [
    {
      key: 'select',
      width: 44,
      header: (
        <Checkbox
          checked={all ? true : sel.size ? 'indeterminate' : false}
          onCheckedChange={() => setSel(all ? new Set() : new Set(BOOKINGS.map((b) => b.id)))}
          aria-label={L({ ar: 'اختر الكل', en: 'Select all' })}
        />
      ),
      cell: (r) => (
        <Checkbox
          checked={sel.has(r.id)}
          onCheckedChange={() => toggle(r.id)}
          aria-label={L({ ar: `اختر ${L(r.name)}`, en: `Select ${L(r.name)}` })}
          className="relative z-10"
        />
      ),
    },
    {
      key: 'patient',
      header: L({ ar: 'المريض', en: 'Patient' }),
      mobile: 'title',
      cell: (r) => <TwoLine value={L(r.name)} caption={<>{L(r.service)} · <bdi dir="ltr">{r.id}</bdi></>} />,
    },
    {
      key: 'doctor',
      header: L({ ar: 'الطبيب', en: 'Doctor' }),
      mobile: 'meta',
      cell: (r) => L(r.doctor),
    },
    {
      key: 'time',
      header: L({ ar: 'الوقت', en: 'Time' }),
      hideBelow: 'lg',
      mobile: 'meta',
      cell: (r) => <bdi>{L(r.time)}</bdi>,
    },
    {
      key: 'status',
      header: L({ ar: 'الحالة', en: 'Status' }),
      mobile: 'status',
      cell: (r) => (
        <Badge variant={STATUS[r.status].v} tone="soft">
          {L(STATUS[r.status].l)}
        </Badge>
      ),
    },
    {
      key: 'total',
      header: L({ ar: 'المبلغ', en: 'Amount' }),
      align: 'end',
      mobile: 'amount',
      cell: (r) => (
        <bdi className="type-price whitespace-nowrap">{formatMoney(r.total, locale)}</bdi>
      ),
    },
  ]
  const rowActions = (r) => (
    <DropdownMenu>
      <SimpleTooltip label={L({ ar: 'خيارات الحجز', en: 'Booking options' })}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={L({ ar: `خيارات ${L(r.name)}`, en: `Options for ${L(r.name)}` })} className="max-md:size-11">
            <Icon name="more" size={16} />
          </Button>
        </DropdownMenuTrigger>
      </SimpleTooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>
          <Icon name="eye" size={16} />
          {L({ ar: 'افتح الحجز', en: 'Open booking' })}
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Icon name="calendar-2" size={16} />
          {L({ ar: 'غيّر الموعد', en: 'Reschedule' })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Icon name="close-circle" size={16} />
          {L({ ar: 'ألغِ الحجز', en: 'Cancel booking' })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <Section id="table" title={L({ ar: 'الجدول', en: 'Table' })} figma="14:1064 · 14:877" code="ui/table.jsx · nabdi/data-table.jsx">
      <Demo label={L({ ar: 'صغّر الشاشة تحت 768 عشان تشوف البطاقات المكدّسة', en: 'Resize below 768 to see stacked list cards' })} className="block">
        <DataTable
          columns={columns}
          rows={BOOKINGS}
          selectedKeys={sel}
          rowHref={() => '#table'}
          rowLabel={(r) => L(r.name)}
          rowActions={rowActions}
          actionsHeader={L({ ar: 'خيارات', en: 'Actions' })}
          caption={L({ ar: 'حجوزات اليوم', en: "Today's bookings" })}
        />
      </Demo>
    </Section>
  )
}

export function PaginationSection() {
  const L = useL()
  const [page, setPage] = useState(2)
  const [p2, setP2] = useState(1)
  return (
    <Section id="pagination" title={L({ ar: 'الترقيم', en: 'Pagination' })} figma="24:321" code="ui/pagination.jsx · nabdi/pager.jsx">
      <Demo label="Default">
        <Pager variant="default" page={page} pageCount={10} onPageChange={setPage} />
      </Demo>
      <Demo label="Default · 2 pages (no ellipsis / last page)">
        <Pager variant="default" page={p2} pageCount={2} onPageChange={setP2} />
      </Demo>
      <Demo label="Compact">
        <Pager variant="compact" page={page} pageCount={10} onPageChange={setPage} />
      </Demo>
    </Section>
  )
}

export function StatCardSection() {
  const L = useL()
  const locale = useLocale()
  const vs = L({ ar: 'عن الأسبوع الماضي', en: 'vs last week' })
  return (
    <Section id="stat-card" title={L({ ar: 'بطاقة الإحصاء', en: 'Stat Card' })} figma="42:387" code="nabdi/stat-card.jsx">
      <div className="grid gap-4 md:grid-cols-2 md:gap-4 xl:grid-cols-4 xl:gap-6">
        <StatCard label={L({ ar: 'إيراد الأسبوع', en: 'Revenue this week' })} icon="wallet-money" value={formatMoney(sar(48600), locale, { decimals: false })} delta="+6%" trend="up" caption={vs} />
        <StatCard label={L({ ar: 'حجوزات الأسبوع', en: 'Bookings this week' })} icon="calendar-2" value="312" delta="+12%" trend="up" caption={vs} />
        <StatCard
          label={L({ ar: 'ما حضروا', en: 'No-shows' })}
          icon="timer-1"
          value="8"
          delta="−3"
          trend="down"
          tone="success"
          caption={L({ ar: 'أقل من الأسبوع الماضي، زين', en: 'fewer than last week, good' })}
        />
        <StatCard label={L({ ar: 'متوسط وقت الرد', en: 'Avg. time to reply' })} icon="clock" value={L({ ar: '1.8 ساعة', en: '1.8 h' })} delta="0%" trend="neutral" caption={vs} />
      </div>
      <Demo label="trend=down, tone=destructive (meaning: bad)">
        <div className="w-full max-w-xs">
          <StatCard label={L({ ar: 'نسبة الحضور', en: 'Attendance rate' })} icon="ranking" value="86%" delta="−4%" trend="down" caption={vs} />
        </div>
      </Demo>
    </Section>
  )
}

export function ChartCardSection() {
  const L = useL()
  const locale = useLocale()
  const m = (n) => gregorianMonthName(n, locale, 'short')
  const months = [7, 8, 9, 10, 11, 12]
  const sales = [61000, 68000, 65000, 76000, 82000, 94200].map((v, i) => ({ label: m(months[i]), sales: v }))
  const spend = [
    [412000, 380000],
    [446000, 392000],
    [430000, 410000],
    [498000, 418000],
    [538000, 455000],
    [584000, 470000],
  ].map(([a, b], i) => ({ label: m(months[i]), y2026: a, y2025: b }))
  const providers = [
    { label: L({ ar: 'العظام', en: 'Orthopaedics' }), value: 342 },
    { label: L({ ar: 'الأسنان', en: 'Dental' }), value: 286 },
    { label: L({ ar: 'الجلدية', en: 'Dermatology' }), value: 251 },
    { label: L({ ar: 'الأطفال', en: 'Pediatrics' }), value: 198 },
    { label: L({ ar: 'غيرها', en: 'Others' }), value: 162 },
  ]
  const terms = [
    { label: L({ ar: 'احجز عن طريق نبضي', en: 'Book through Nabdi' }), value: 58 },
    { label: L({ ar: 'أونلاين', en: 'Online' }), value: 27 },
    { label: L({ ar: 'حضوري', en: 'Walk-in' }), value: 15 },
  ]
  const money = (v) => formatMoney(sar(v), locale, { decimals: false })
  return (
    <Section id="chart-card" title={L({ ar: 'بطاقة الرسم البياني', en: 'Chart Card' })} figma="32:401 · 32:422" code="nabdi/chart-card.jsx · ui/chart.jsx">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <ChartCard
          type="area"
          title={L({ ar: 'الإيراد', en: 'Revenue' })}
          period={L({ ar: 'يوليو – ديسمبر 2026', en: 'Jul – Dec 2026' })}
          trend="+18%"
          data={sales}
          xKey="label"
          series={[{ key: 'sales', label: L({ ar: 'الإيراد', en: 'Revenue' }) }]}
          valueFormatter={money}
          footer={L({ ar: '94,200 ر.س إيراد آخر 30 يوم، أعلى شهر هالسنة.', en: 'SAR 94,200 in revenue over the last 30 days, the best month this year.' })}
        />
        <ChartCard
          type="bar"
          title={L({ ar: 'الحجوزات حسب العيادة', en: 'Bookings by clinic' })}
          period={L({ ar: 'هالشهر', en: 'This month' })}
          trend="+8.1%"
          data={providers}
          series={[{ key: 'value', label: L({ ar: 'الحجوزات', en: 'Bookings' }) }]}
          footer={L({ ar: 'العظام بالمقدمة بـ 342 حجز.', en: 'Orthopaedics leads with 342 bookings.' })}
        />
        <ChartCard
          type="line"
          title={L({ ar: 'المستحقات من التسويات (ر.س)', en: 'Settlement payouts (SAR)' })}
          period={L({ ar: '2026 مقارنة بـ 2025', en: '2026 vs 2025' })}
          trend="+24.3%"
          data={spend}
          series={[
            { key: 'y2026', label: '2026' },
            { key: 'y2025', label: '2025' },
          ]}
          valueFormatter={money}
        />
        <ChartCard
          type="donut"
          title={L({ ar: 'قنوات الحجز', en: 'Booking channels' })}
          period={L({ ar: 'هالشهر', en: 'This month' })}
          data={terms}
          totalLabel={L({ ar: 'حجز', en: 'Bookings' })}
          footer={L({ ar: 'أكثر من نص الحجوزات جات عن طريق نبضي.', en: 'More than half of all bookings came through Nabdi.' })}
        />
      </div>
    </Section>
  )
}

export function StepperSection() {
  const L = useL()
  const caseSteps = [
    { label: L({ ar: 'مسودة', en: 'Draft' }) },
    { label: L({ ar: 'انرسلت للمريض', en: 'Sent to patient' }) },
    { label: L({ ar: 'وافق المريض', en: 'Patient approved' }) },
    { label: L({ ar: 'قيد التنفيذ', en: 'In progress' }) },
    { label: L({ ar: 'مكتملة', en: 'Completed' }) },
  ]
  return (
    <Section id="stepper" title={L({ ar: 'خطوات الحالة', en: 'Stepper' })} figma="39:585 (Booking Stepper)" code="nabdi/stepper.jsx">
      <Demo label="Horizontal · NB-C-2207" className="block">
        <Stepper variant="horizontal" steps={caseSteps} current={2} label={L({ ar: 'مراحل الحالة', en: 'Case stages' })} />
      </Demo>
      <Demo label="Compact (below md)" className="block max-w-sm">
        <Stepper variant="compact" steps={caseSteps} current={2} />
      </Demo>
    </Section>
  )
}

export function PageHeaderSection() {
  const L = useL()
  const props = {
    title: L({ ar: 'الخدمات والأسعار', en: 'Services & prices' }),
    description: L({ ar: 'كل خدماتك وأسعارها في فروعك', en: 'All your services and prices across your branches' }),
    secondary: { label: L({ ar: 'صدّر', en: 'Export' }), icon: 'export' },
    primary: { label: L({ ar: 'أضف خدمة', en: 'Add service' }), icon: 'add' },
  }
  const tabs = (
    <Tabs defaultValue="services">
      <TabsList>
        <TabsTrigger value="services">{L({ ar: 'الخدمات', en: 'Services' })}</TabsTrigger>
        <TabsTrigger value="packages">{L({ ar: 'الباقات', en: 'Packages' })}</TabsTrigger>
        <TabsTrigger value="home">{L({ ar: 'الرعاية المنزلية', en: 'Home care' })}</TabsTrigger>
        <TabsTrigger value="hidden">{L({ ar: 'المخفية', en: 'Hidden' })}</TabsTrigger>
      </TabsList>
    </Tabs>
  )
  return (
    <Section id="page-header" title={L({ ar: 'رأس الصفحة', en: 'Page Header' })} figma="42:240" code="nabdi/page-header.jsx">
      <Demo label="Desktop (lg+) · primary rightmost in both languages · tabs row at the logical start" className="block">
        <div className="rounded-xl bg-background p-6">
          <PageHeader variant="desktop" {...props} titleAs="h3" tabs={tabs} />
        </div>
      </Demo>
      <Demo label="Mobile (<lg) · one round primary icon button" className="block">
        <div className="max-w-[704px] rounded-xl bg-background p-6">
          <PageHeader variant="mobile" {...props} titleAs="h3" />
        </div>
      </Demo>
    </Section>
  )
}
