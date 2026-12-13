'use client'

// Showcase C — overlays, shell, page patterns and Supply local patterns (builder agent C).
// Copy is word-for-word from the Supply Figma file where a frame shows it; lines marked "gap copy" were written to
// fill design gaps (not drawn in Figma) and are listed in the Wave 0 report.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { formatMoney, formatPercent, sar } from '@/lib/money'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { DateField } from '@/components/nabdi/date-field'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  ResponsiveMenu,
} from '@/components/nabdi/responsive-dialog'
import { LanguageSwitch } from '@/components/nabdi/language-switch'
import { SidebarItem } from '@/components/nabdi/sidebar-item'
import { RailItem } from '@/components/nabdi/rail-item'
import { DashboardHeader } from '@/components/nabdi/dashboard-header'
import { FilterBar } from '@/components/nabdi/filter-bar'
import { HelpBar } from '@/components/nabdi/help-bar'
import { OfferCard } from '@/components/nabdi/offer-card'
import { ProductCard } from '@/components/nabdi/product-card'
import { CartItem } from '@/components/nabdi/cart-item'
import { OrderSummary } from '@/components/nabdi/order-summary'
import { QuantityStepper } from '@/components/nabdi/quantity-stepper'
import { SummaryBox } from '@/components/portal/summary-box'
import { Rating, RatingInput } from '@/components/portal/rating'
import { ChannelRows } from '@/components/portal/channel-rows'
import { SectionNav } from '@/components/portal/section-nav'
import { ActionRow } from '@/components/portal/action-row'

/* ---------- shared bits ---------- */

/** Label + control + description (DS Field 9:213 layout: vertical gap 8). */
function Fld({ label, required, htmlFor, description, children }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {description && <p className="type-body-sm text-muted-foreground">{description}</p>}
    </div>
  )
}

const C = {
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  open: { ar: 'افتح', en: 'Open' },
}

/* ---------- Stock: Write-off dialog (Supply 40:4389) ---------- */

function WriteOffBody() {
  const L = useL()
  const locale = useLocale()
  return (
    <>
      <DialogHeader>
        <DialogTitle>{L({ ar: 'سجّل إتلاف تشغيلة', en: 'Record a batch write-off' })}</DialogTitle>
        <DialogDescription>
          {L({
            ar: 'الكمية تنخصم من المخزون وتنحسب خسارة بسعر التكلفة. ما تقدر تتراجع بعد الحفظ.',
            en: "The quantity comes off stock and counts as a loss at cost. You can't undo it after saving.",
          })}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <Fld label={L({ ar: 'التشغيلة', en: 'Batch' })} required htmlFor="wo-batch">
          <Select defaultValue="b1">
            <SelectTrigger id="wo-batch" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="b1">{L({ ar: 'شاش معقم 10×10 سم (100) · B-2605-0117', en: 'Sterile gauze 10×10 cm (100) · B-2605-0117' })}</SelectItem>
              <SelectItem value="b2">{L({ ar: 'كحول طبي 70% 500 مل · B-2606-0044', en: 'Medical alcohol 70% 500 ml · B-2606-0044' })}</SelectItem>
            </SelectContent>
          </Select>
        </Fld>
        <Fld
          label={L({ ar: 'الكمية', en: 'Quantity' })}
          required
          htmlFor="wo-qty"
          description={L({ ar: 'كل المتبقي في التشغيلة · فرع النخيل', en: "All that's left in the batch · Al Nakheel" })}
        >
          <Input id="wo-qty" defaultValue="40" inputMode="numeric" />
        </Fld>
        <Fld label={L({ ar: 'السبب', en: 'Reason' })} required htmlFor="wo-reason">
          <Select defaultValue="expired">
            <SelectTrigger id="wo-reason" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="expired">{L({ ar: 'انتهت صلاحيتها', en: 'Expired' })}</SelectItem>
              <SelectItem value="damaged">{L({ ar: 'تالفة', en: 'Damaged' })}</SelectItem>
            </SelectContent>
          </Select>
        </Fld>
        <SummaryBox
          tone="destructive"
          lines={[
            { label: L({ ar: 'تكلفة العلبة', en: 'Cost per box' }), value: formatMoney(1900, locale) },
            { label: L({ ar: 'الخسارة بالتكلفة', en: 'Loss at cost' }), value: formatMoney(-76000, locale, { decimals: false }), tint: 'loss' },
          ]}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{L(C.cancel)}</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button variant="destructive">{L({ ar: 'سجّل الإتلاف', en: 'Record write-off' })}</Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}

/* ---------- Stock: Add batch sheet (Supply 40:3200) ---------- */

function AddBatchFields({ idp = 'ab' }) {
  const L = useL()
  const locale = useLocale()
  const [cost, setCost] = React.useState('24.00')
  const [price, setPrice] = React.useState('29.50')
  const [qty, setQty] = React.useState('180')
  const [expiry, setExpiry] = React.useState('2027-04-18')
  const c = sar(cost || 0)
  const p = sar(price || 0)
  const q = Number(qty || 0)
  const margin = c ? ((p - c) / c) * 100 : 0 // Figma: margin on cost (24.00 → 29.50 = 22.9%)
  return (
    <>
      <Fld label={L({ ar: 'المنتج', en: 'Product' })} required htmlFor={`${idp}-product`}>
        <Select defaultValue="gloves">
          <SelectTrigger id={`${idp}-product`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="gloves">{L({ ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves M (100 pcs)' })}</SelectItem>
            <SelectItem value="gauze">{L({ ar: 'شاش معقم 10×10 سم (100)', en: 'Sterile gauze 10×10 cm (100)' })}</SelectItem>
          </SelectContent>
        </Select>
      </Fld>
      <Fld
        label={L({ ar: 'رقم التشغيلة', en: 'Batch number' })}
        required
        htmlFor={`${idp}-batch`}
        description={L({ ar: 'مكتوب على الكرتون أو فاتورة المورد', en: "Printed on the carton or the supplier's invoice" })}
      >
        <Input id={`${idp}-batch`} defaultValue="B-2612-0091" dir="ltr" />
      </Fld>
      <Fld label={L({ ar: 'الفرع', en: 'Branch' })} required htmlFor={`${idp}-branch`}>
        <Select defaultValue="nakheel">
          <SelectTrigger id={`${idp}-branch`} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="nakheel">{L({ ar: 'فرع النخيل', en: 'Al Nakheel' })}</SelectItem>
            <SelectItem value="olaya">{L({ ar: 'فرع العليا', en: 'Al Olaya' })}</SelectItem>
          </SelectContent>
        </Select>
      </Fld>
      <Fld label={L({ ar: 'الكمية', en: 'Quantity' })} required htmlFor={`${idp}-qty`} description={L({ ar: 'بالعلبة', en: 'In boxes' })}>
        <Input id={`${idp}-qty`} value={qty} onChange={(e) => setQty(e.target.value)} inputMode="numeric" />
      </Fld>
      <div className="grid grid-cols-2 gap-3">
        <Fld label={L({ ar: 'تكلفة العلبة', en: 'Cost per box' })} required htmlFor={`${idp}-cost`}>
          <CurrencyInput id={`${idp}-cost`} value={cost} onChange={(e) => setCost(e.target.value)} />
        </Fld>
        <Fld label={L({ ar: 'سعر البيع', en: 'Selling price' })} required htmlFor={`${idp}-price`}>
          <CurrencyInput id={`${idp}-price`} value={price} onChange={(e) => setPrice(e.target.value)} />
        </Fld>
      </div>
      <Fld
        label={L({ ar: 'تاريخ الانتهاء', en: 'Expiry date' })}
        required
        htmlFor={`${idp}-expiry`}
        description={L({ ar: 'تقدر تختار بالميلادي من التقويم', en: 'You can pick a Gregorian date in the calendar' })}
      >
        <DateField id={`${idp}-expiry`} value={expiry} onChange={setExpiry} />
      </Fld>
      <SummaryBox
        lines={[
          { label: L({ ar: 'هامش الربح', en: 'Profit margin' }), value: formatPercent(margin, { decimals: 1, locale }) },
          { label: L({ ar: 'الربح المتوقع للتشغيلة', en: 'Expected profit on the batch' }), value: formatMoney((p - c) * q, locale, { decimals: 'auto' }), tint: p >= c ? 'profit' : 'loss' },
          { label: L({ ar: 'المساعد يقترح', en: 'The assistant suggests' }), value: L({ ar: `بيع بـ ${formatMoney(2950, 'ar')}`, en: `Sell at ${formatMoney(2950, 'en')}` }) },
        ]}
      />
    </>
  )
}

function AddBatchSheet({ size = 'default', trigger }) {
  const L = useL()
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent size={size}>
        <SheetHeader>
          <SheetTitle>{L({ ar: 'أضف تشغيلة', en: 'Add batch' })}</SheetTitle>
          <SheetDescription>
            {L({
              ar: 'سجّل تشغيلة استلمتها يدوي. التشغيلات اللي توصل من أوامر الشراء تنضاف لحالها.',
              en: 'Record a batch you received by hand. Batches that come in from purchase orders are added on their own.',
            })}
          </SheetDescription>
        </SheetHeader>
        <SheetBody>
          <AddBatchFields />
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline">{L(C.cancel)}</Button>
          </SheetClose>
          <SheetClose asChild>
            <Button>{L({ ar: 'احفظ التشغيلة', en: 'Save batch' })}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/** Assistant Math sheet (480): the worked example from the Help article (900 − 740 = 160). Gap copy. */
function MathSheet({ trigger }) {
  const L = useL()
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent size="lg">
        <SheetHeader>
          <SheetTitle>{L({ ar: 'كيف حسبنا الكمية', en: 'How we worked out the quantity' })}</SheetTitle>
          <SheetDescription>{L({ ar: 'قفازات نيتريل مقاس M (100 قطعة) · فرع النخيل', en: 'Nitrile gloves M (100 pcs) · Al Nakheel' })}</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <SummaryBox
            lines={[
              { label: L({ ar: 'مخزونك الحين', en: 'Your stock now' }), value: L({ ar: '900 علبة', en: '900 boxes' }) },
              { label: L({ ar: 'تحتاج لـ 30 يوم', en: 'You need for 30 days' }), value: L({ ar: '740 علبة', en: '740 boxes' }) },
              { label: L({ ar: 'الزيادة', en: 'Surplus' }), value: L({ ar: '160 علبة', en: '160 boxes' }), tint: 'profit' },
            ]}
          />
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline">{L({ ar: 'عدّل', en: 'Edit' })}</Button>
          </SheetClose>
          <SheetClose asChild>
            <Button>{L({ ar: 'اعرضها في السوق', en: 'List on the market' })}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/* ---------- framed preview box ---------- */
function Frame({ className, children, label }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <div className="type-label-xs text-muted-foreground">{label}</div>}
      <div className={cn('overflow-hidden rounded-xl border border-border bg-background', className)}>{children}</div>
    </div>
  )
}

/* ================================================================== */

export function ShowcaseC() {
  const L = useL()
  const locale = useLocale()
  const [cmdOpen, setCmdOpen] = React.useState(false)
  const [emptyQ, setEmptyQ] = React.useState(locale === 'ar' ? 'قفازات لاتكس XL' : 'Latex gloves XL')

  // Filter bar state (Marketplace · All products 84:929)
  const [q, setQ] = React.useState('')
  const [chips, setChips] = React.useState(['devices', 'consumables'])
  const CHIP_LABEL = { devices: { ar: 'أجهزة', en: 'Devices' }, consumables: { ar: 'مستهلكات', en: 'Consumables' } }
  const chipList = chips.map((k) => ({ key: k, label: L(CHIP_LABEL[k]), onRemove: () => setChips((c) => c.filter((x) => x !== k)) }))
  const filterControls = [
    <Select key="prov" defaultValue="all">
      <SelectTrigger className="w-full" aria-label={L({ ar: 'المزوّد', en: 'Provider' })}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{L({ ar: 'كل المزوّدين', en: 'All providers' })}</SelectItem>
        <SelectItem value="gulf">{L({ ar: 'مستودع الخليج الطبي', en: 'Gulf Medical Depot' })}</SelectItem>
        <SelectItem value="waha">{L({ ar: 'شركة الواحة للمستلزمات', en: 'Al Waha Supplies Co.' })}</SelectItem>
      </SelectContent>
    </Select>,
    <Select key="deliv" defaultValue="3d">
      <SelectTrigger className="w-full" aria-label={L({ ar: 'التوصيل', en: 'Delivery' })}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="any">{L({ ar: 'أي وقت', en: 'Any time' })}</SelectItem>
        <SelectItem value="3d">{L({ ar: 'يوصل خلال 3 أيام', en: 'Delivers within 3 days' })}</SelectItem>
      </SelectContent>
    </Select>,
    <Select key="cat" defaultValue="all">
      <SelectTrigger className="w-full" aria-label={L({ ar: 'الفئة', en: 'Category' })}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">{L({ ar: 'كل الفئات', en: 'All categories' })}</SelectItem>
        <SelectItem value="devices">{L({ ar: 'أجهزة', en: 'Devices' })}</SelectItem>
        <SelectItem value="consumables">{L({ ar: 'مستهلكات', en: 'Consumables' })}</SelectItem>
      </SelectContent>
    </Select>,
  ]
  const filterProps = {
    search: { value: q, onChange: (e) => setQ(e.target.value), placeholder: L({ ar: 'دوّر على منتج أو رمز أو مزوّد', en: 'Search a product, code or provider' }) },
    controls: filterControls,
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => setChips([]),
    results: L({ ar: '248 منتج', en: '248 products' }),
    chips: chipList,
    onClearAll: () => setChips([]),
  }

  // Cart (Marketplace · Cart 89:2419)
  const [cart, setCart] = React.useState([
    { key: 'gloves', provider: 'gulf', qty: 200, unit: 2240, max: 3200, title: { ar: 'قفازات نيتريل M (100 قطعة)', en: 'Nitrile gloves M (100 pcs)' }, exp: '11/1449' },
    { key: 'masks', provider: 'gulf', qty: 100, unit: 1850, max: 9000, title: { ar: 'كمامات 3 طبقات (50 قطعة)', en: '3-ply masks (50 pcs)' }, exp: '02/1450' },
    { key: 'gauze', provider: 'waha', qty: 50, unit: 3400, max: 1850, title: { ar: 'شاش معقم مقاس 10 سم (100 قطعة)', en: 'Sterile gauze 10 cm (100 pcs)' }, exp: '09/1449' },
  ])
  const PROVIDERS = {
    gulf: { name: { ar: 'مستودع الخليج الطبي', en: 'Gulf Medical Depot' }, rating: 4.8, meta: { ar: 'يوصل خلال يومين · 3 رجب 1448', en: 'Delivers in 2 days · 3 Rajab 1448' } },
    waha: { name: { ar: 'شركة الواحة للمستلزمات', en: 'Al Waha Supplies Co.' }, rating: 4.6, meta: { ar: 'يوصل خلال يوم · 2 رجب 1448', en: 'Delivers in 1 day · 2 Rajab 1448' } },
  }
  const lineMeta = (it) =>
    locale === 'ar'
      ? `${it.qty} علبة × ${formatMoney(it.unit, 'ar')} · تنتهي ${it.exp}`
      : `${it.qty} boxes × ${formatMoney(it.unit, 'en')} · Expires ${it.exp}`
  const subtotal = cart.reduce((s, it) => s + it.qty * it.unit, 0)
  const nProducts = cart.length

  // Patterns
  const [channels, setChannels] = React.useState({ whatsapp: true, email: true })
  const [stars, setStars] = React.useState({ ontime: 5, quality: 5, prices: 4, response: 5 })
  const [section, setSection] = React.useState('company')
  const [stepQty, setStepQty] = React.useState(200)

  return (
    <div>
      {/* ---------------- Overlays ---------------- */}
      <Section id="dialog" title="Dialog" figma="20:436" code="ui/dialog.jsx · size sm | default | lg">
        <Demo label={L({ ar: 'المقاسات · الزر الأساسي على اليمين في اللغتين', en: 'Sizes · primary visually rightmost in both languages' })}>
          {['sm', 'default', 'lg'].map((s) => (
            <Dialog key={s}>
              <DialogTrigger asChild>
                <Button variant={s === 'default' ? 'default' : 'outline'}>
                  {s === 'default' ? L({ ar: 'سجّل إتلاف (512)', en: 'Record write-off (512)' }) : `${s} · ${s === 'sm' ? 400 : 720}`}
                </Button>
              </DialogTrigger>
              <DialogContent size={s}>
                <WriteOffBody />
              </DialogContent>
            </Dialog>
          ))}
        </Demo>
      </Section>

      <Section id="alert-dialog" title="Alert Dialog" figma="20:537" code="ui/alert-dialog.jsx · tone default | destructive · no X, Esc/scrim don't close">
        <Demo>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'أرسل طلب التسعير', en: 'Send the RFQ' })}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{L({ ar: 'ترسل طلب التسعير لـ 5 مزوّدين؟', en: 'Send the RFQ to 5 providers?' })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {L({ ar: 'بيوصلهم الطلب على طول، وتقدر تتابع العروض من صفحة طلبات التسعير.', en: "They'll get it right away; follow the quotes on the RFQs page." })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{L({ ar: 'ارجع', en: 'Go back' })}</AlertDialogCancel>
                <AlertDialogAction>{L({ ar: 'أرسل الطلب', en: 'Send RFQ' })}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">{L({ ar: 'احذف المسودة', en: 'Delete draft' })}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent tone="destructive">
              <AlertDialogHeader>
                <AlertDialogTitle>{L({ ar: 'تبي تحذف المسودة؟', en: 'Delete this draft?' })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {L({ ar: 'بتنحذف المسودة نهائيًا وما تقدر ترجعها.', en: "The draft is deleted for good and can't be brought back." })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{L({ ar: 'خلّها', en: 'Keep it' })}</AlertDialogCancel>
                <AlertDialogAction>{L({ ar: 'احذف المسودة', en: 'Delete draft' })}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Demo>
      </Section>

      <Section id="sheet" title="Sheet" figma="21:482" code='ui/sheet.jsx · side="end" | "start" · size default 400 | lg 480'>
        <Demo>
          <AddBatchSheet trigger={<Button>{L({ ar: 'أضف تشغيلة (400)', en: 'Add batch (400)' })}</Button>} />
          <MathSheet trigger={<Button variant="link">{L({ ar: 'شوف الحسبة (480)', en: 'See the math (480)' })}</Button>} />
        </Demo>
      </Section>

      <Section id="bottom-sheet" title="Bottom Sheet" figma="21:657" code="nabdi/responsive-dialog.jsx · Dialog/Sheet ≥768 · Bottom Sheet <768">
        <Demo label={L({ ar: 'نفس المحتوى، تحت 768 يطلع من تحت (هنا مجبور على الجوال)', en: 'Same content; below 768 it rises from the bottom (forced to mobile here)' })}>
          <ResponsiveDialog kind="sheet" mode="mobile">
            <ResponsiveDialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'أضف تشغيلة · جوال', en: 'Add batch · mobile' })}</Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{L({ ar: 'أضف تشغيلة', en: 'Add batch' })}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>
                  {L({ ar: 'سجّل تشغيلة استلمتها يدوي. التشغيلات اللي توصل من أوامر الشراء تنضاف لحالها.', en: 'Record a batch you received by hand. Batches that come in from purchase orders are added on their own.' })}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogBody>
                <AddBatchFields idp="ab-m" />
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter>
                <ResponsiveDialogClose asChild>
                  <Button variant="outline">{L(C.cancel)}</Button>
                </ResponsiveDialogClose>
                <ResponsiveDialogClose asChild>
                  <Button>{L({ ar: 'احفظ التشغيلة', en: 'Save batch' })}</Button>
                </ResponsiveDialogClose>
              </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
          <ResponsiveDialog kind="dialog">
            <ResponsiveDialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'سجّل إتلاف · تلقائي', en: 'Record write-off · auto' })}</Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{L({ ar: 'سجّل إتلاف تشغيلة', en: 'Record a batch write-off' })}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>
                  {L({ ar: 'الكمية تنخصم من المخزون وتنحسب خسارة بسعر التكلفة. ما تقدر تتراجع بعد الحفظ.', en: "The quantity comes off stock and counts as a loss at cost. You can't undo it after saving." })}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogFooter>
                <ResponsiveDialogClose asChild>
                  <Button variant="outline">{L(C.cancel)}</Button>
                </ResponsiveDialogClose>
                <ResponsiveDialogClose asChild>
                  <Button variant="destructive">{L({ ar: 'سجّل الإتلاف', en: 'Record write-off' })}</Button>
                </ResponsiveDialogClose>
              </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </Demo>
      </Section>

      <Section id="dropdown-menu" title="Dropdown Menu · Menu Item" figma="17:351 · 17:232" code='ui/dropdown-menu.jsx · align="end" · nabdi/responsive-dialog ResponsiveMenu'>
        <Demo label={L({ ar: 'قائمة ⋯ لصف التشغيلة', en: 'Batch row ⋯ menu' })}>
          <DropdownMenu>
            <SimpleTooltip label={L({ ar: 'خيارات التشغيلة', en: 'Batch options' })}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={L({ ar: 'خيارات التشغيلة', en: 'Batch options' })}>
                  <Icon name="more" size={16} />
                </Button>
              </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent>
              <DropdownMenuLabel>
                <bdi>B-2605-0117</bdi>
              </DropdownMenuLabel>
              <DropdownMenuItem>
                <Icon name="eye" size={16} />
                {L({ ar: 'افتح المنتج', en: 'Open product' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="arrow-swap-horizontal" size={16} />
                {L({ ar: 'انقلها لفرع ثاني', en: 'Move to another branch' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="tag" size={16} />
                {L({ ar: 'اعرضها بخصم', en: 'List at a discount' })}
                <DropdownMenuShortcut>⌘D</DropdownMenuShortcut>
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                <Icon name="printer" size={16} />
                {L({ ar: 'اطبع الملصق', en: 'Print label' })}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive">
                <Icon name="trash" size={16} />
                {L({ ar: 'سجّل إتلاف', en: 'Record write-off' })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ResponsiveMenu
            mode="mobile"
            title={<bdi>B-2605-0117</bdi>}
            trigger={
              <Button variant="outline" size="sm">
                {L({ ar: 'نفس القائمة · جوال (صفوف 48)', en: 'Same menu · mobile (48 rows)' })}
              </Button>
            }
            items={[
              { key: 'o', icon: 'eye', label: L({ ar: 'افتح المنتج', en: 'Open product' }) },
              { key: 'm', icon: 'arrow-swap-horizontal', label: L({ ar: 'انقلها لفرع ثاني', en: 'Move to another branch' }) },
              { key: 'w', icon: 'trash', label: L({ ar: 'سجّل إتلاف', en: 'Record write-off' }), variant: 'destructive', separatorBefore: true },
            ]}
          />
        </Demo>
      </Section>

      <Section id="command" title="Command" figma="18:396" code="ui/command.jsx · CommandDialog (⌘K)">
        <Demo className="items-start">
          <div className="w-[360px] overflow-hidden rounded-md border border-border shadow-md">
            <Command>
              <CommandInput placeholder={L({ ar: 'دوّر على منتج، تشغيلة أو طلب', en: 'Search products, batches or orders' })} />
              <CommandList>
                <CommandEmpty>{L({ ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' })}</CommandEmpty>
                <CommandGroup heading={L({ ar: 'منتجات', en: 'Products' })}>
                  <CommandItem>
                    <Icon name="box" size={16} />
                    {L({ ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves M (100 pcs)' })}
                  </CommandItem>
                  <CommandItem>
                    <Icon name="box" size={16} />
                    {L({ ar: 'شاش معقم 10×10 سم (100)', en: 'Sterile gauze 10×10 cm (100)' })}
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading={L({ ar: 'تشغيلات وطلبات', en: 'Batches and orders' })}>
                  <CommandItem>
                    <Icon name="barcode" size={16} />
                    <bdi>B-2610-0156</bdi>
                  </CommandItem>
                  <CommandItem>
                    <Icon name="task" size={16} />
                    <bdi>PO-1448-125</bdi>
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>
          </div>
          <div className="w-[360px] overflow-hidden rounded-md border border-border shadow-md">
            <Command>
              <CommandInput value={emptyQ} onValueChange={setEmptyQ} />
              <CommandList>
                <CommandEmpty>{L({ ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' })}</CommandEmpty>
              </CommandList>
            </Command>
          </div>
          <Button variant="outline" onClick={() => setCmdOpen(true)}>
            <Icon name="search-normal-1" size={16} />
            {L({ ar: 'افتح البحث', en: 'Open search' })}
            <kbd className="ms-1 rounded-sm border border-border bg-muted px-1 type-label-xs text-muted-foreground" dir="ltr">
              ⌘K
            </kbd>
          </Button>
          <CommandDialog open={cmdOpen} onOpenChange={setCmdOpen} title={L({ ar: 'البحث', en: 'Search' })} description={L({ ar: 'دوّر على منتج، تشغيلة أو طلب', en: 'Search products, batches or orders' })}>
            <CommandInput placeholder={L({ ar: 'دوّر على منتج، تشغيلة أو طلب', en: 'Search products, batches or orders' })} />
            <CommandList>
              <CommandEmpty>{L({ ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' })}</CommandEmpty>
              <CommandGroup heading={L({ ar: 'منتجات', en: 'Products' })}>
                <CommandItem onSelect={() => setCmdOpen(false)}>
                  <Icon name="box" size={16} />
                  {L({ ar: 'قفازات نيتريل مقاس M (100 قطعة)', en: 'Nitrile gloves M (100 pcs)' })}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </CommandDialog>
        </Demo>
      </Section>

      {/* ---------------- Shell ---------------- */}
      <Section id="breadcrumb" title="Breadcrumb" figma="24:218" code="ui/breadcrumb.jsx">
        <Breadcrumb hideBelowMd={false}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#breadcrumb">{L({ ar: 'الرئيسية', en: 'Home' })}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#breadcrumb">{L({ ar: 'المخزون', en: 'Stock' })}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{L({ ar: 'قرب الانتهاء', en: 'Near expiry' })}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </Section>

      <Section id="language-switch" title="Language Switch" figma="28:796" code="nabdi/language-switch.jsx">
        <Demo>
          <LanguageSwitch />
        </Demo>
      </Section>

      <Section id="sidebar-item" title="Sidebar Item" figma="27:225" code="nabdi/sidebar-item.jsx">
        <div className="flex w-64 flex-col gap-0.5 rounded-xl border border-sidebar-border bg-sidebar p-3">
          <SidebarItem icon="element-3" label={L({ ar: 'لوحة التحكم', en: 'Dashboard' })} />
          <SidebarItem icon="shop" label={L({ ar: 'السوق', en: 'Marketplace' })} active />
          <SidebarItem icon="magic-star" label={L({ ar: 'المساعد الذكي', en: 'Smart assistant' })} count={6} />
        </div>
      </Section>

      <Section id="rail-item" title="Rail Item" figma="27:235" code="nabdi/rail-item.jsx · tooltip on the logical end">
        <div className="flex w-16 flex-col items-center gap-0.5 rounded-xl border border-sidebar-border bg-sidebar p-3">
          <RailItem icon="element-3" label={L({ ar: 'لوحة التحكم', en: 'Dashboard' })} />
          <RailItem icon="shop" label={L({ ar: 'السوق', en: 'Marketplace' })} active />
          <RailItem icon="box" label={L({ ar: 'المخزون', en: 'Stock' })} />
        </div>
      </Section>


      <Section id="dashboard-header" title="Dashboard Header" figma="28:889" code="nabdi/dashboard-header.jsx">
        <Frame label="1184">
          <DashboardHeader
            sticky={false}
            crumbs={[{ label: L({ ar: 'الرئيسية', en: 'Home' }), href: '/dashboard' }, { label: L({ ar: 'السوق', en: 'Marketplace' }), href: '/marketplace' }, { label: L({ ar: 'السلة', en: 'Cart' }) }]}
          />
        </Frame>
      </Section>

      {/* ---------------- Page patterns & widgets ---------------- */}
      <Section id="filter-bar" title="Filter Bar" figma="42:695" code="nabdi/filter-bar.jsx">
        <Demo label="Desktop" className="block">
          <FilterBar {...filterProps} mode="desktop" />
        </Demo>
        <Demo label="Mobile · 390" className="block">
          <div className="w-[390px] max-w-full rounded-xl border border-border bg-background p-4">
            <FilterBar {...filterProps} mode="mobile" />
          </div>
        </Demo>
      </Section>

      <Section id="help-bar" title="Help Bar" figma="100:2256" code="nabdi/help-bar.jsx">
        <div className="rounded-xl bg-linear-135 from-primary-soft to-background p-8">
          <HelpBar
            title={L({ ar: 'ما لقيت جوابك؟', en: "Didn't find your answer?" })}
            subtitle={L({ ar: 'افتح تذكرة وفريق نبضي يرد عليك', en: 'Open a ticket and the Nabdi team will reply' })}
            onClick={() => {}}
          />
        </div>
      </Section>

      <Section id="offer-card" title="Offer Card" figma="36:235" code="nabdi/offer-card.jsx · gold = offers only">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <OfferCard
            title={L({ ar: 'شاش معقم 10×10 (100)', en: 'Sterile gauze 10×10 (100)' })}
            provider={L({ ar: 'مجمع الشفاء الطبي · 320 علبة', en: 'Al Shifa Medical Complex · 320 boxes' })}
            amount={1380}
            oldAmount={1840}
            percent={25}
            meta={L({ ar: 'التشغيلة تنتهي 10/1448 · بعد 3 أشهر', en: 'Batch expires 10/1448 · in 3 months' })}
            ctaLabel={L({ ar: 'أضف للسلة', en: 'Add to cart' })}
          />
          <OfferCard
            title={L({ ar: 'محلول ملحي 500 مل', en: 'Saline 500 ml' })}
            provider={L({ ar: 'مستودع الخليج الطبي · 1,200 عبوة', en: 'Gulf Medical Depot · 1,200 bags' })}
            amount={670}
            oldAmount={960}
            percent={30}
            meta={L({ ar: 'التشغيلة تنتهي 09/1448 · بعد شهرين', en: 'Batch expires 09/1448 · in 2 months' })}
            ctaLabel={L({ ar: 'أضف للسلة', en: 'Add to cart' })}
          />
          <OfferCard
            title={L({ ar: 'مسحات كحولية (200)', en: 'Alcohol swabs (200)' })}
            provider={L({ ar: 'شركة الواحة للمستلزمات · 400 علبة', en: 'Al Waha Supplies Co. · 400 boxes' })}
            amount={960}
            oldAmount={1200}
            percent={20}
            meta={L({ ar: 'التشغيلة تنتهي 11/1448 · بعد 4 أشهر', en: 'Batch expires 11/1448 · in 4 months' })}
            ctaLabel={L({ ar: 'أضف للسلة', en: 'Add to cart' })}
          />
        </div>
      </Section>

      <Section id="product-card" title="Product card (Service Card)" figma="36:299" code="nabdi/product-card.jsx · price + CTA pinned to the bottom">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: 'box', t: { ar: 'قفازات نيتريل M (100 قطعة)', en: 'Nitrile gloves M (100 pcs)' }, n: 5, r: 4.8, d: { ar: 'خلال يومين', en: 'In 2 days' }, s: { ar: '3,200 علبة', en: '3,200 boxes' }, a: 2240 },
            { icon: 'box', t: { ar: 'شاش معقم 10×10 سم (100)', en: 'Sterile gauze 10×10 cm (100)' }, n: 4, r: 4.7, d: { ar: 'خلال يومين', en: 'In 2 days' }, s: { ar: '1,850 علبة', en: '1,850 boxes' }, a: 1780 },
            { icon: 'box', t: { ar: 'سرنجات 5 مل (100 حبة)', en: 'Syringes 5 ml (100 pcs)' }, n: 6, r: 4.9, d: { ar: 'خلال 3 أيام', en: 'In 3 days' }, s: { ar: '2,400 علبة', en: '2,400 boxes' }, a: 1680 },
            { icon: 'drop', t: { ar: 'محلول ملحي 0.9% 500 مل', en: 'Saline 0.9% 500 ml' }, n: 3, r: 4.8, d: { ar: 'خلال يومين', en: 'In 2 days' }, s: { ar: '5,600 عبوة', en: '5,600 bags' }, a: 920 },
          ].map((p) => (
            <ProductCard
              key={p.t.en}
              icon={p.icon}
              title={L(p.t)}
              description={
                locale === 'ar' ? (
                  <>
                    من {p.n} مزوّدين · <Rating value={p.r} /> أعلى تقييم
                  </>
                ) : (
                  <>
                    {p.n} providers · top rating <Rating value={p.r} />
                  </>
                )
              }
              meta={[
                { icon: 'clock', text: L(p.d) },
                { icon: 'box', text: L(p.s) },
              ]}
              amount={p.a}
              ctaLabel={L({ ar: 'أضف للسلة', en: 'Add to cart' })}
              href="/marketplace"
            />
          ))}
        </div>
      </Section>

      <Section id="cart-item" title="Cart Item · Order Summary" figma="37:356 · 37:445" code="nabdi/cart-item.jsx · nabdi/order-summary.jsx · nabdi/quantity-stepper.jsx">
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-6">
            {['gulf', 'waha'].map((pk) => {
              const items = cart.filter((c) => c.provider === pk)
              if (!items.length) return null
              const pv = PROVIDERS[pk]
              const sub = items.reduce((s, it) => s + it.qty * it.unit, 0)
              return (
                <section key={pk} className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
                  <header className="flex flex-col gap-1">
                    <h3 className="type-title text-foreground">{L(pv.name)}</h3>
                    <p className="type-body-sm text-muted-foreground">
                      <Rating value={pv.rating} /> · {L(pv.meta)}
                    </p>
                  </header>
                  {items.map((it) => (
                    <CartItem
                      key={it.key}
                      title={L(it.title)}
                      meta={lineMeta(it)}
                      quantity={it.qty}
                      max={it.max}
                      amount={it.qty * it.unit}
                      onQuantityChange={(v) => setCart((c) => c.map((x) => (x.key === it.key ? { ...x, qty: v } : x)))}
                      onRemove={() => setCart((c) => c.filter((x) => x.key !== it.key))}
                    />
                  ))}
                  <div className="flex items-center justify-between gap-4 border-t border-border pt-4">
                    <span className="type-body-sm text-muted-foreground">{L({ ar: 'مجموع المزوّد قبل الضريبة', en: 'Provider subtotal before VAT' })}</span>
                    <bdi className="type-title tabular-nums text-foreground">{formatMoney(sub, locale)}</bdi>
                  </div>
                </section>
              )
            })}
          </div>
          <OrderSummary
            subtotal={subtotal}
            labels={{ subtotal: L({ ar: `المجموع (${nProducts} منتجات)`, en: `Subtotal (${nProducts} products)` }) }}
            ctaLabel={L({ ar: 'كمّل الطلب', en: 'Continue to checkout' })}
            ctaIcon="arrow-right"
            note={L({ ar: 'الدفع آجل 30 يوم أو مدى أو تحويل بنكي', en: 'Pay on 30-day terms, mada or bank transfer' })}
            className="lg:sticky lg:top-6"
          />
        </div>
      </Section>

      {/* ---------------- Supply local patterns ---------------- */}
      <Section id="supply-patterns" title="Supply patterns" figma="map §1.3 · §6.15–16" code="src/components/supply/*">
        <Demo label="SummaryBox · muted (profit) / destructive (loss)" className="items-start">
          <SummaryBox
            className="w-[352px]"
            lines={[
              { label: L({ ar: 'هامش الربح', en: 'Profit margin' }), value: formatPercent(22.9, { locale }) },
              { label: L({ ar: 'الربح المتوقع للتشغيلة', en: 'Expected profit on the batch' }), value: formatMoney(99000, locale, { decimals: false }), tint: 'profit' },
            ]}
          />
          <SummaryBox
            className="w-[352px]"
            tone="destructive"
            lines={[
              { label: L({ ar: 'تكلفة العلبة', en: 'Cost per box' }), value: formatMoney(1900, locale) },
              { label: L({ ar: 'الخسارة بالتكلفة', en: 'Loss at cost' }), value: formatMoney(-76000, locale, { decimals: false }), tint: 'loss' },
            ]}
          />
        </Demo>

        <Demo label="Rating · RatingInput (amber, never gold)" className="items-start gap-8">
          <span className="type-h3 text-foreground">
            <Rating value={4.7} />
          </span>
          <div className="flex w-[440px] max-w-full flex-col gap-3">
            {[
              ['ontime', { ar: 'الالتزام بالموعد', en: 'On time' }],
              ['quality', { ar: 'جودة التشغيلات وصلاحيتها', en: 'Batch quality and shelf life' }],
              ['prices', { ar: 'الأسعار', en: 'Prices' }],
              ['response', { ar: 'سرعة الرد على الطلبات', en: 'Response to requests' }],
            ].map(([k, lbl]) => (
              <div key={k} className="flex items-center justify-between gap-4">
                <span className="type-label-sm text-foreground">{L(lbl)}</span>
                <RatingInput label={L(lbl)} value={stars[k]} onChange={(v) => setStars((s) => ({ ...s, [k]: v }))} />
              </div>
            ))}
          </div>
        </Demo>

        <Demo label="ChannelRows · never app-only" className="block">
          <ChannelRows
            className="w-[352px] max-w-full"
            legend={L({ ar: 'وين ترسلها؟', en: 'Where should we send it?' })}
            value={channels}
            onChange={setChannels}
            details={{ whatsapp: '0551234567', sms: '0551234567', email: 'accounts@alshifa.sa' }}
          />
        </Demo>

        <Demo label="SectionNav · card ≥1024, Select below" className="block">
          <SectionNav
            className="w-[272px]"
            value={section}
            onValueChange={setSection}
            items={[
              { key: 'company', icon: 'buildings-2', label: L({ ar: 'المنشأة', en: 'Company' }) },
              { key: 'branches', icon: 'location', label: L({ ar: 'الفروع', en: 'Branches' }) },
              { key: 'users', icon: 'profile-2-user', label: L({ ar: 'المستخدمين والصلاحيات', en: 'Users & roles' }) },
              { key: 'payment', icon: 'receipt-2', label: L({ ar: 'الدفع والضريبة', en: 'Payment & VAT' }) },
              { key: 'assistant', icon: 'magic-star', label: L({ ar: 'حدود المساعد', en: 'Assistant thresholds' }) },
            ]}
          />
        </Demo>

        <Demo label="ActionRow · 768 end-of-page actions (primary rightmost)" className="block">
          <ActionRow showFrom="all">
            <Button variant="outline">
              <Icon name="wallet-money" size={16} />
              {L({ ar: 'سجّل دفعة', en: 'Record payment' })}
            </Button>
            <Button>
              <Icon name="send-2" size={16} />
              {L({ ar: 'أرسل الفاتورة', en: 'Send invoice' })}
            </Button>
          </ActionRow>
        </Demo>

        <Demo label="QuantityStepper · − n + in both directions">
          <QuantityStepper value={stepQty} onChange={setStepQty} min={1} max={3200} />
        </Demo>
      </Section>
    </div>
  )
}
