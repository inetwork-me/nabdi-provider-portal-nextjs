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

const BATCHES = [
  { id: 'B-2611-0457', name: { ar: 'مناديل كحول', en: 'Alcohol swabs' }, code: 'SW-200', qty: 380, exp: '11/1449', status: 'ok', total: sar(6650) },
  { id: 'B-2609-0233', name: { ar: 'شاش معقم 10×10', en: 'Sterile gauze 10×10' }, code: 'GZ-1010', qty: 120, exp: '03/1449', status: 'near', total: sar(2280) },
  { id: 'B-2608-0129', name: { ar: 'لفافة شاش', en: 'Gauze roll' }, code: 'GZ-R05', qty: 24, exp: '08/1448', status: 'reserved', total: sar(576) },
  { id: 'B-2607-0381', name: { ar: 'كانيولا وريدية 22G', en: 'IV cannula 22G' }, code: 'CN-22G', qty: 50, exp: '06/1448', status: 'expired', total: sar(3600) },
  { id: 'B-2611-0412', name: { ar: 'ميزان حرارة رقمي', en: 'Digital thermometer' }, code: 'TH-D01', qty: 40, exp: '10/1450', status: 'ok', total: sar(1800) },
]
const STATUS = {
  ok: { v: 'success', l: { ar: 'متوفر', en: 'In stock' } },
  near: { v: 'warning', l: { ar: 'قرب الانتهاء', en: 'Near expiry' } },
  reserved: { v: 'info', l: { ar: 'محجوز', en: 'Reserved' } },
  expired: { v: 'destructive', l: { ar: 'منتهية', en: 'Expired' } },
}

export function TableSection() {
  const L = useL()
  const locale = useLocale()
  const [sel, setSel] = useState(new Set(['B-2609-0233']))
  const toggle = (id) =>
    setSel((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const all = sel.size === BATCHES.length
  const columns = [
    {
      key: 'select',
      width: 44,
      header: (
        <Checkbox
          checked={all ? true : sel.size ? 'indeterminate' : false}
          onCheckedChange={() => setSel(all ? new Set() : new Set(BATCHES.map((b) => b.id)))}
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
      key: 'product',
      header: L({ ar: 'المنتج', en: 'Product' }),
      mobile: 'title',
      cell: (r) => <TwoLine value={L(r.name)} caption={<bdi dir="ltr">{`${r.code} · ${r.id}`}</bdi>} />,
    },
    {
      key: 'qty',
      header: L({ ar: 'الكمية', en: 'Quantity' }),
      mobile: 'meta',
      cell: (r) => L({ ar: `${r.qty} علبة`, en: `${r.qty} boxes` }),
    },
    {
      key: 'exp',
      header: L({ ar: 'تنتهي', en: 'Expires' }),
      hideBelow: 'lg',
      mobile: 'meta',
      cell: (r) => (
        <span>
          <span className="md:hidden">{L({ ar: 'تنتهي ', en: 'Exp. ' })}</span>
          <bdi dir="ltr">{r.exp}</bdi>
        </span>
      ),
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
      header: L({ ar: 'القيمة', en: 'Value' }),
      align: 'end',
      mobile: 'amount',
      cell: (r) => (
        <bdi className="type-price whitespace-nowrap">{formatMoney(r.total, locale)}</bdi>
      ),
    },
  ]
  const rowActions = (r) => (
    <DropdownMenu>
      <SimpleTooltip label={L({ ar: 'خيارات التشغيلة', en: 'Batch options' })}>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={L({ ar: `خيارات ${L(r.name)}`, en: `Options for ${L(r.name)}` })} className="max-md:size-11">
            <Icon name="more" size={16} />
          </Button>
        </DropdownMenuTrigger>
      </SimpleTooltip>
      <DropdownMenuContent align="end">
        <DropdownMenuItem>
          <Icon name="eye" size={16} />
          {L({ ar: 'افتح التشغيلة', en: 'Open batch' })}
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Icon name="shop" size={16} />
          {L({ ar: 'اعرضها في السوق', en: 'List on market' })}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <Icon name="trash" size={16} />
          {L({ ar: 'أتلف', en: 'Write off' })}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
  return (
    <Section id="table" title={L({ ar: 'الجدول', en: 'Table' })} figma="14:1064 · 14:877" code="ui/table.jsx · nabdi/data-table.jsx">
      <Demo label={L({ ar: 'صغّر الشاشة تحت 768 عشان تشوف البطاقات المكدّسة', en: 'Resize below 768 to see stacked list cards' })} className="block">
        <DataTable
          columns={columns}
          rows={BATCHES}
          selectedKeys={sel}
          rowHref={() => '#table'}
          rowLabel={(r) => L(r.name)}
          rowActions={rowActions}
          actionsHeader={L({ ar: 'خيارات', en: 'Actions' })}
          caption={L({ ar: 'تشغيلات المخزون', en: 'Stock batches' })}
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
        <StatCard label={L({ ar: 'قيمة المخزون', en: 'Stock value' })} icon="box" value={formatMoney(sar(248600), locale, { decimals: false })} delta="+6%" trend="up" caption={vs} />
        <StatCard label={L({ ar: 'متوسط التوفير', en: 'Average saving' })} icon="money-recive" value="8.4%" delta="+1.2%" trend="up" caption={vs} />
        <StatCard
          label={L({ ar: 'تشغيلات قرب الانتهاء', en: 'Batches near expiry' })}
          icon="timer-1"
          value="8"
          delta="−3"
          trend="down"
          tone="success"
          caption={L({ ar: 'أقل من الأسبوع الماضي، زين', en: 'fewer than last week, good' })}
        />
        <StatCard label={L({ ar: 'متوسط وقت القبول', en: 'Avg. time to accept' })} icon="clock" value={L({ ar: '1.8 ساعة', en: '1.8 h' })} delta="0%" trend="neutral" caption={vs} />
      </div>
      <Demo label="trend=down, tone=destructive (meaning: bad)">
        <div className="w-full max-w-xs">
          <StatCard label={L({ ar: 'نسبة الفوز بالعروض', en: 'Offer win rate' })} icon="ranking" value="34%" delta="−4%" trend="down" caption={vs} />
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
  const sales = [6100, 6800, 6500, 7600, 8200, 9420].map((v, i) => ({ label: m(months[i]), sales: v }))
  const spend = [
    [412000, 380000],
    [446000, 392000],
    [430000, 410000],
    [498000, 418000],
    [538000, 455000],
    [584000, 470000],
  ].map(([a, b], i) => ({ label: m(months[i]), y2026: a, y2025: b }))
  const providers = [
    { label: L({ ar: 'الخليج', en: 'Gulf' }), value: 342 },
    { label: L({ ar: 'الواحة', en: 'Al Waha' }), value: 286 },
    { label: L({ ar: 'النخبة', en: 'Al Nukhba' }), value: 251 },
    { label: L({ ar: 'الشفاء', en: 'Al Shifa' }), value: 198 },
    { label: L({ ar: 'غيرهم', en: 'Others' }), value: 162 },
  ]
  const terms = [
    { label: L({ ar: 'آجل 30 يوم', en: '30-day terms' }), value: 74 },
    { label: L({ ar: 'تحويل بنكي', en: 'Bank transfer' }), value: 31 },
    { label: L({ ar: 'مدى', en: 'mada' }), value: 14 },
    { label: L({ ar: 'نقدي', en: 'Cash' }), value: 9 },
  ]
  const money = (v) => formatMoney(sar(v), locale, { decimals: false })
  return (
    <Section id="chart-card" title={L({ ar: 'بطاقة الرسم البياني', en: 'Chart Card' })} figma="32:401 · 32:422" code="nabdi/chart-card.jsx · ui/chart.jsx">
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
        <ChartCard
          type="area"
          title={L({ ar: 'المبيعات', en: 'Sales' })}
          period={L({ ar: 'يوليو – ديسمبر 2026', en: 'Jul – Dec 2026' })}
          trend="+18%"
          data={sales}
          xKey="label"
          series={[{ key: 'sales', label: L({ ar: 'المبيعات', en: 'Sales' }) }]}
          valueFormatter={money}
          footer={L({ ar: '9,420 ر.س مبيعات آخر 30 يوم، أعلى شهر هالسنة.', en: 'SAR 9,420 in sales over the last 30 days, the best month this year.' })}
        />
        <ChartCard
          type="bar"
          title={L({ ar: 'الطلبات حسب المزوّد', en: 'Orders by provider' })}
          period={L({ ar: 'هالشهر', en: 'This month' })}
          trend="+8.1%"
          data={providers}
          series={[{ key: 'value', label: L({ ar: 'الطلبات', en: 'Orders' }) }]}
          footer={L({ ar: 'الخليج بالمقدمة بـ 342 طلب، وغيرهم عندهم مجال.', en: 'Gulf leads with 342 orders; the others have room to grow.' })}
        />
        <ChartCard
          type="line"
          title={L({ ar: 'الإنفاق على المشتريات (ر.س)', en: 'Purchase spend (SAR)' })}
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
          title={L({ ar: 'شروط الدفع', en: 'Payment terms' })}
          period={L({ ar: 'فواتير هالشهر', en: 'Invoices this month' })}
          data={terms}
          totalLabel={L({ ar: 'فاتورة', en: 'Invoices' })}
          footer={L({ ar: 'الآجل 30 يوم يغطي أكثر من نص الفواتير.', en: '30-day terms cover more than half of all invoices.' })}
        />
      </div>
    </Section>
  )
}

export function StepperSection() {
  const L = useL()
  const rfq = [
    { label: L({ ar: 'مسودة', en: 'Draft' }) },
    { label: L({ ar: 'مرسل', en: 'Sent' }) },
    { label: L({ ar: 'وصلت عروض', en: 'Offers in' }) },
    { label: L({ ar: 'ترسية', en: 'Awarded' }) },
    { label: L({ ar: 'مغلق', en: 'Closed' }) },
  ]
  const po = [
    { label: L({ ar: 'اعتماد', en: 'Approval' }) },
    { label: L({ ar: 'قبول المزوّد', en: 'Provider accepted' }) },
    { label: L({ ar: 'تجهيز', en: 'Preparing' }) },
    { label: L({ ar: 'شحن', en: 'Shipping' }) },
    { label: L({ ar: 'استلام', en: 'Received' }) },
  ]
  return (
    <Section id="stepper" title={L({ ar: 'خطوات الحالة', en: 'Stepper' })} figma="39:585 (Booking Stepper)" code="nabdi/stepper.jsx">
      <Demo label="Horizontal · RFQ-1448-058" className="block">
        <Stepper variant="horizontal" steps={rfq} current={2} label={L({ ar: 'حالة طلب التسعير', en: 'RFQ status' })} />
      </Demo>
      <Demo label="Horizontal · PO-1448-125" className="block">
        <Stepper variant="horizontal" steps={po} current={3} label={L({ ar: 'مراحل أمر الشراء', en: 'Purchase order stages' })} />
      </Demo>
      <Demo label="Compact (below md)" className="block max-w-sm">
        <Stepper variant="compact" steps={rfq} current={2} />
      </Demo>
    </Section>
  )
}

export function PageHeaderSection() {
  const L = useL()
  const props = {
    title: L({ ar: 'المخزون', en: 'Stock' }),
    description: L({ ar: 'كل منتجاتك وتشغيلاتها في فروعك', en: 'All your products and batches across your branches' }),
    secondary: { label: L({ ar: 'صدّر', en: 'Export' }), icon: 'export' },
    primary: { label: L({ ar: 'أضف تشغيلة', en: 'Add batch' }), icon: 'add' },
  }
  const tabs = (
    <Tabs defaultValue="products">
      <TabsList>
        <TabsTrigger value="products">{L({ ar: 'المنتجات', en: 'Products' })}</TabsTrigger>
        <TabsTrigger value="batches">{L({ ar: 'التشغيلات', en: 'Batches' })}</TabsTrigger>
        <TabsTrigger value="expiry">{L({ ar: 'قرب الانتهاء', en: 'Near expiry' })}</TabsTrigger>
        <TabsTrigger value="moves">{L({ ar: 'الحركات', en: 'Movements' })}</TabsTrigger>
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
