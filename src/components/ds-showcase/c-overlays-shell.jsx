'use client'

// Showcase C — overlays, shell, page patterns and the portal patterns (builder D, Wave 0).
// Every overlay demo is a real Provider Portal overlay; copy is word for word from Figma (file A WZGuyPZFRyksd2LHFG5gAY,
// file B 3jPeXmDynM5uXdatzI7m7Y, file C WgW8TmYfbGcn6XhGnMy2Ux). Ids are in each Section's `figma`.
// Lines marked "gap copy" are not drawn in Figma and are listed in the Wave 0 report.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { formatMoney, netFromGross } from '@/lib/money'
import { DEMO_TODAY, parseISO } from '@/lib/dates'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { RadioGroup } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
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
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Command, CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { DateField } from '@/components/nabdi/date-field'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { OtpField } from '@/components/nabdi/otp-field'
import { TimeSlotPicker } from '@/components/nabdi/time-slot-picker'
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
import { OrderSummary } from '@/components/nabdi/order-summary'
import { SummaryBox } from '@/components/portal/summary-box'
import { Rating } from '@/components/portal/rating'
import { ChannelRows } from '@/components/portal/channel-rows'
import { SectionNav } from '@/components/portal/section-nav'
import { ActionRow } from '@/components/portal/action-row'

/* ---------- shared bits ---------- */

/** Label + control + description (DS Field layout: vertical gap 6–8). */
function Fld({ label, required, htmlFor, description, children, className }) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <Label htmlFor={htmlFor} required={required}>
        {label}
      </Label>
      {children}
      {description && <p className="type-body-sm text-muted-foreground">{description}</p>}
    </div>
  )
}

/** A Select showing one drawn value (the other options are not drawn in Figma). */
function OneSelect({ id, value, label, className, ariaLabel }) {
  return (
    <Select defaultValue={value}>
      <SelectTrigger id={id} className={cn('w-full', className)} aria-label={ariaLabel}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={value}>{label}</SelectItem>
      </SelectContent>
    </Select>
  )
}

const C = {
  goBack: { ar: 'تراجع', en: 'Go back' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
}

const isFriday = (iso) => parseISO(iso).getUTCDay() === 5

/* ---------- Bookings: Open case dialog (A 38:19609 / EN 41:25598) · Dialog sm ---------- */

function OpenCaseBody() {
  const L = useL()
  return (
    <>
      <DialogHeader>
        <DialogTitle>{L({ ar: 'افتح حالة للمريض', en: 'Open a case' })}</DialogTitle>
        <DialogDescription>
          {L({
            ar: 'امسح رمز المريض من تطبيق نبضي عشان تبدأ الحالة. الكشف مدفوع مسبقًا.',
            en: 'Scan the patient’s Nabdi code to start the case. The consultation is prepaid.',
          })}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-muted px-4 py-6">
          <Icon name="scan-barcode" size={40} className="text-primary" />
          <p className="text-center type-body-sm text-muted-foreground">{L({ ar: 'وجّه الكاميرا على رمز المريض', en: 'Point the camera at the patient’s code' })}</p>
        </div>
        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="type-caption text-muted-foreground">{L({ ar: 'أو', en: 'or' })}</span>
          <Separator className="flex-1" />
        </div>
        <div className="flex flex-col items-center gap-1.5">
          <Label id="oc-code-label">{L({ ar: 'رمز المريض (6 أرقام)', en: 'Patient code (6 digits)' })}</Label>
          <OtpField aria-labelledby="oc-code-label" value="482916" />
        </div>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{L(C.goBack)}</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button>{L({ ar: 'افتح الحالة', en: 'Open case' })}</Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}

/* ---------- Bookings: Decline dialog (A 31:10476 / EN 35:24642) · Dialog default ---------- */

const DECLINE_REASONS = [
  { key: 'no-time', label: { ar: 'ما فيه وقت متاح عند الطبيب', en: 'No free time with the doctor' } },
  { key: 'leave', label: { ar: 'الطبيب في إجازة', en: 'Doctor on leave' } },
  { key: 'not-offered', label: { ar: 'الخدمة ما تتوفر في هالفرع', en: 'Service not offered at this branch' } },
  { key: 'other', label: { ar: 'سبب ثاني', en: 'Another reason' } },
]

function DeclineBody() {
  const L = useL()
  const [reason, setReason] = React.useState('no-time')
  return (
    <>
      <DialogHeader>
        <DialogTitle>{L({ ar: 'ترفض طلب لمى السبيعي؟', en: 'Decline Lama Al-Subaie’s request?' })}</DialogTitle>
        <DialogDescription>{L({ ar: 'نبلّغها بالسبب ونقترح عليها أوقات ثانية متاحة.', en: 'We’ll tell her why and suggest other open times.' })}</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <fieldset className="flex flex-col gap-4">
          <legend className="mb-4 type-label-sm text-foreground">{L({ ar: 'وش السبب؟', en: 'What’s the reason?' })}</legend>
          <RadioGroup value={reason} onValueChange={setReason} className="gap-4">
            {DECLINE_REASONS.map((r) => (
              <ChoiceRow key={r.key} control="radio" value={r.key} id={`dc-${r.key}`} label={L(r.label)} className="min-h-0" />
            ))}
          </RadioGroup>
        </fieldset>
        <Fld label={L({ ar: 'ملاحظة للمريضة', en: 'Note to patient' })} htmlFor="dc-note">
          <Textarea id="dc-note" placeholder={L({ ar: 'اكتب لها كلمة (اختياري)', en: 'Add a note for her (optional)' })} className="min-h-24" />
        </Fld>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{L(C.goBack)}</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button variant="destructive">{L({ ar: 'ارفض الطلب', en: 'Decline request' })}</Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}

/* ---------- Bookings: Reschedule dialog (A 31:10635 / EN 35:24718) · Dialog lg ---------- */

// Dr. Reem's slots as drawn: 10:00 and 5:30 PM booked; Friday closed; Mon 5 Rajab 4:30 PM picked.
const RESCHEDULE_SLOTS = {
  morning: ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30'].map((time) => ({ time, booked: time === '10:00' })),
  evening: ['16:00', '16:30', '17:00', '17:30', '18:00', '18:30'].map((time) => ({ time, booked: time === '17:30' })),
}

function RescheduleBody() {
  const L = useL()
  const [date, setDate] = React.useState('2026-12-14')
  const [time, setTime] = React.useState('16:30')
  const [notify, setNotify] = React.useState(true)
  return (
    <>
      <DialogHeader>
        <DialogTitle>{L({ ar: 'غيّر موعد عمر باوزير', en: 'Reschedule Omar Bawazir' })}</DialogTitle>
        <DialogDescription>
          {L({ ar: 'اختر يوم ووقت جديد، ونرسل له الموعد بالطرق المتوفرة في ملفه.', en: 'Pick a new day and time; we’ll send it through the contacts in his file.' })}
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <p className="rounded-lg bg-muted px-3 py-2.5 type-body-sm text-muted-foreground">
          {L({ ar: 'الموعد الحالي: الأحد 4 رجب · 2:00 م', en: 'Current: Sun 4 Rajab · 2:00 PM' })}
        </p>
        <TimeSlotPicker
          className="max-w-none"
          showContinue={false}
          title={L({ ar: 'د. ريم الشهري', en: 'Dr. Reem Al-Shehri' })}
          start={DEMO_TODAY}
          minDate={DEMO_TODAY}
          date={date}
          onDateChange={(d) => {
            setDate(d)
            setTime(undefined)
          }}
          time={time}
          onTimeChange={setTime}
          getSlots={() => RESCHEDULE_SLOTS}
          isDayDisabled={isFriday}
        />
        <ChoiceRow
          control="checkbox"
          id="rs-notify"
          checked={notify}
          onCheckedChange={(v) => setNotify(v === true)}
          label={L({ ar: 'بلّغ المريض بالموعد الجديد', en: 'Tell the patient about the new time' })}
          description={L({ ar: 'رسالة نصية وواتساب وتطبيق نبضي (ما عنده بريد)', en: 'SMS, WhatsApp and Nabdi app (no email on file)' })}
        />
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{L(C.goBack)}</Button>
        </DialogClose>
        <DialogClose asChild>
          <Button disabled={!date || !time}>{L({ ar: 'احفظ الموعد الجديد', en: 'Save new time' })}</Button>
        </DialogClose>
      </DialogFooter>
    </>
  )
}

/* ---------- Services: Add service sheet (B 2021:3127 / EN 2023:12377) ---------- */

function AddServiceFields({ idp = 'as' }) {
  const L = useL()
  const [visit, setVisit] = React.useState('home')
  return (
    <>
      <Fld label={L({ ar: 'اسم الخدمة', en: 'Service name' })} htmlFor={`${idp}-name`}>
        <Input id={`${idp}-name`} defaultValue={L({ ar: 'محلول وريدي بالبيت', en: 'IV drip at home' })} />
      </Fld>
      <div className="grid grid-cols-2 gap-3">
        <Fld label={L({ ar: 'الفئة', en: 'Category' })} htmlFor={`${idp}-cat`}>
          <OneSelect id={`${idp}-cat`} value="home-care" label={L({ ar: 'رعاية منزلية', en: 'Home care' })} />
        </Fld>
        <Fld label={L({ ar: 'تخصص نبضي', en: 'Nabdi specialty' })} htmlFor={`${idp}-spec`}>
          <OneSelect id={`${idp}-spec`} value="nursing" label={L({ ar: 'التمريض', en: 'Nursing' })} />
        </Fld>
      </div>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 type-label-sm text-foreground">{L({ ar: 'نوع الزيارة', en: 'Visit type' })}</legend>
        <RadioGroup value={visit} onValueChange={setVisit} className="gap-2">
          <ChoiceRow control="radio" value="clinic" id={`${idp}-clinic`} label={L({ ar: 'بالعيادة', en: 'At clinic' })} className="min-h-0" />
          <ChoiceRow control="radio" value="home" id={`${idp}-home`} label={L({ ar: 'زيارة منزلية', en: 'Home visit' })} className="min-h-0" />
        </RadioGroup>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Fld label={L({ ar: 'المدة', en: 'Duration' })} htmlFor={`${idp}-dur`}>
          <OneSelect id={`${idp}-dur`} value="45" label={L({ ar: '45 دقيقة', en: '45 min' })} />
        </Fld>
        <Fld label={L({ ar: 'السعر شامل الضريبة (ر.س)', en: 'Price incl. VAT (SAR)' })} htmlFor={`${idp}-price`}>
          <Input id={`${idp}-price`} defaultValue="220.00" inputMode="decimal" />
        </Fld>
      </div>
      <Fld label={L({ ar: 'الفروع', en: 'Branches' })} htmlFor={`${idp}-branches`}>
        <OneSelect id={`${idp}-branches`} value="az-na" label={L({ ar: 'العزيزية · النسيم', en: 'Aziziyah · Al Naseem' })} />
      </Fld>
      <Alert variant="info">
        <AlertDescription>{L({ ar: 'نبضي يراجعها خلال يومين عمل، ونبلغك بالإشعارات.', en: 'Nabdi reviews it within 2 working days and notifies you.' })}</AlertDescription>
      </Alert>
    </>
  )
}

const ADD_SERVICE = {
  title: { ar: 'أضف خدمة', en: 'Add service' },
  desc: { ar: 'تطلع للمرضى بعد ما يوافق عليها نبضي', en: 'Patients see it once Nabdi approves it' },
  send: { ar: 'أرسل للمراجعة', en: 'Send for review' },
}

function AddServiceSheet({ size = 'default', trigger }) {
  const L = useL()
  return (
    <Sheet>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent size={size}>
        <SheetHeader>
          <SheetTitle>{L(ADD_SERVICE.title)}</SheetTitle>
          <SheetDescription>{L(ADD_SERVICE.desc)}</SheetDescription>
        </SheetHeader>
        <SheetBody>
          <AddServiceFields idp={`as-${size}`} />
        </SheetBody>
        <SheetFooter>
          <SheetClose asChild>
            <Button variant="outline">{L(C.cancel)}</Button>
          </SheetClose>
          <SheetClose asChild>
            <Button>{L(ADD_SERVICE.send)}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

/* ---------- Case NB-C-2207 plan (A Case draft 37:17795 / EN 41:20130) ---------- */

const PLAN = [
  { key: 'physio', qty: 8, unit: 18000, title: { ar: 'جلسة علاج طبيعي للركبة', en: 'Knee physiotherapy session' }, meta: { ar: 'علاج طبيعي · 45 دقيقة', en: 'Physiotherapy · 45 min' } },
  { key: 'mri', qty: 1, unit: 85000, title: { ar: 'رنين مغناطيسي للركبة', en: 'Knee MRI' }, meta: { ar: 'أشعة · مرة وحدة', en: 'Imaging · once' } },
  { key: 'ortho', qty: 2, unit: 15000, title: { ar: 'مراجعة عظام', en: 'Orthopaedic follow-up' }, meta: { ar: 'د. خالد المطيري · 20 دقيقة', en: 'Dr. Khalid Al-Mutairi · 20 min' } },
]
const PLAN_TOTAL = PLAN.reduce((s, l) => s + l.qty * l.unit, 0) // 259000 halalas, VAT included
const NABDI_FEE = Math.round(PLAN_TOTAL * 0.1) // 25900
const PAYMENT_FEE = Math.round(PLAN_TOTAL * 0.025) // 6475
const YOU_EARN = PLAN_TOTAL - NABDI_FEE - PAYMENT_FEE // 226625

/** "What you'll earn" lines, word for word from the Earnings card 37:18441. */
function useEarningsLines() {
  const L = useL()
  const locale = useLocale()
  const m = (h) => <span className="whitespace-nowrap">{formatMoney(h, locale)}</span>
  return [
    { label: L({ ar: 'إجمالي الخطة', en: 'Plan total' }), value: m(PLAN_TOTAL) },
    { label: L({ ar: 'عمولة نبضي (10%)', en: 'Nabdi commission (10%)' }), value: m(-NABDI_FEE) },
    { label: L({ ar: 'رسوم بوابة الدفع (2.5%)', en: 'Payment gateway fees (2.5%)' }), value: m(-PAYMENT_FEE) },
    { label: L({ ar: 'الصافي لك', en: 'Your net' }), value: m(YOU_EARN) },
  ]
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
  const [emptyQ, setEmptyQ] = React.useState('NB-B-9999')
  const earnings = useEarningsLines()

  // Filter bar state (Bookings › List: AR 18:5745 → bar 18:6159 / EN 33:13105 → bar 33:13112)
  const [q, setQ] = React.useState('')
  const [filterDate, setFilterDate] = React.useState(DEMO_TODAY)
  const [chips, setChips] = React.useState(['nabdi', 'online', 'walkin'])
  const CHIP_LABEL = { nabdi: { ar: 'نبضي', en: 'Nabdi' }, online: { ar: 'أونلاين', en: 'Online' }, walkin: { ar: 'حضوري', en: 'Walk-in' } }
  const chipList = chips.map((k) => ({ key: k, label: L(CHIP_LABEL[k]), onRemove: () => setChips((c) => c.filter((x) => x !== k)) }))
  const filterControls = [
    <OneSelect key="clinic" value="all" label={L({ ar: 'كل العيادات', en: 'All clinics' })} ariaLabel={L({ ar: 'العيادة', en: 'Clinic' })} />,
    <DateField key="date" value={filterDate} onChange={setFilterDate} today={DEMO_TODAY} aria-label={L({ ar: 'التاريخ', en: 'Date' })} />,
    <OneSelect key="status" value="all" label={L({ ar: 'كل الحالات', en: 'All statuses' })} ariaLabel={L({ ar: 'الحالة', en: 'Status' })} />,
  ]
  const filterProps = {
    search: { value: q, onChange: (e) => setQ(e.target.value), placeholder: L({ ar: 'دوّر على مريض أو رقم حجز', en: 'Search patient or booking no.' }) },
    controls: filterControls,
    slotClassNames: ['w-[180px]', 'w-[200px]', 'w-[160px]'],
    onReset: () => setChips([]),
    results: L({ ar: '24 حجز', en: '24 bookings' }),
    chips: chipList,
    onClearAll: () => setChips([]),
  }

  // Portal patterns
  const [channels, setChannels] = React.useState({ nabdi: true, sms: true, whatsapp: true })
  const [section, setSection] = React.useState('facility')

  return (
    <div>
      {/* ---------------- Overlays ---------------- */}
      <Section id="dialog" title="Dialog" figma="20:436 · portal 38:19609 / 31:10476 / 31:10635 (EN 41:25598 / 35:24642 / 35:24718)" code="ui/dialog.jsx · size sm | default | lg">
        <Demo label={L({ ar: 'sm 400 افتح حالة · default 512 الرفض · lg 720 تغيير الموعد · الزر الأساسي على اليمين', en: 'sm 400 Open case · default 512 Decline · lg 720 Reschedule · primary visually rightmost' })}>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Icon name="scan-barcode" size={16} />
                {L({ ar: 'افتح حالة', en: 'Open case' })}
              </Button>
            </DialogTrigger>
            <DialogContent size="sm">
              <OpenCaseBody />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'اعتذار', en: 'Decline' })}</Button>
            </DialogTrigger>
            <DialogContent>
              <DeclineBody />
            </DialogContent>
          </Dialog>
          <Dialog>
            <DialogTrigger asChild>
              <Button>{L({ ar: 'غيّر الموعد', en: 'Reschedule' })}</Button>
            </DialogTrigger>
            <DialogContent size="lg">
              <RescheduleBody />
            </DialogContent>
          </Dialog>
        </Demo>
      </Section>

      <Section id="alert-dialog" title="Alert Dialog" figma="20:537 · portal B 2021:3859 (EN 2023:12619) · A 31:10986 (EN 35:24925)" code="ui/alert-dialog.jsx · tone default | destructive · no X, Esc/scrim don't close">
        <Demo>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline">
                <Icon name="eye-slash" size={16} />
                {L({ ar: 'اخفِ الخدمة', en: 'Hide service' })}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{L({ ar: 'تخفي كشف جلدية؟', en: 'Hide Dermatology consultation?' })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {L({
                    ar: 'ما تطلع للمرضى في نبضي والموقع. المواعيد المحجوزة تبقى، وتقدر ترجعها متى ما بغيت.',
                    en: 'Patients won’t see it on Nabdi or your website. Booked appointments stay; you can show it again any time.',
                  })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{L({ ar: 'تراجع', en: 'Back' })}</AlertDialogCancel>
                <AlertDialogAction>{L({ ar: 'اخفها', en: 'Hide' })}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive">{L({ ar: 'ألغِ الحجز', en: 'Cancel booking' })}</Button>
            </AlertDialogTrigger>
            <AlertDialogContent tone="destructive">
              <AlertDialogHeader>
                <AlertDialogTitle>{L({ ar: 'تلغي حجز عمر باوزير؟', en: 'Cancel Omar Bawazir’s booking?' })}</AlertDialogTitle>
                <AlertDialogDescription>
                  {L({ ar: 'موعده الأحد 4 رجب 2:00 م. نبلّغه بالإلغاء وينفتح الوقت لغيره.', en: 'His slot is Sun 4 Rajab, 2:00 PM. We’ll tell him and free the slot.' })}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{L({ ar: 'لا، خلّه', en: 'No, keep it' })}</AlertDialogCancel>
                <AlertDialogAction>{L({ ar: 'إيه، ألغِ الحجز', en: 'Yes, cancel it' })}</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </Demo>
      </Section>

      <Section id="sheet" title="Sheet" figma="21:482 · portal B 2021:3127 (EN 2023:12377)" code='ui/sheet.jsx · side="end" | "start" · size default 400 | lg 480'>
        <Demo label={L({ ar: 'أضف خدمة · نفس الشيت بالمقاسين', en: 'Add service · the same sheet at both sizes' })}>
          <AddServiceSheet
            trigger={
              <Button>
                <Icon name="add" size={16} />
                {L({ ar: 'أضف خدمة (400)', en: 'Add service (400)' })}
              </Button>
            }
          />
          <AddServiceSheet size="lg" trigger={<Button variant="outline">{L({ ar: 'أضف خدمة (480)', en: 'Add service (480)' })}</Button>} />
        </Demo>
      </Section>

      <Section id="bottom-sheet" title="Bottom Sheet" figma="21:657" code="nabdi/responsive-dialog.jsx · Dialog/Sheet ≥768 · Bottom Sheet <768">
        <Demo label={L({ ar: 'نفس المحتوى، تحت 768 يطلع من تحت (الأول مجبور على الجوال)', en: 'Same content; below 768 it rises from the bottom (the first one forced to mobile)' })}>
          <ResponsiveDialog kind="sheet" mode="mobile">
            <ResponsiveDialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'أضف خدمة · جوال', en: 'Add service · mobile' })}</Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{L(ADD_SERVICE.title)}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>{L(ADD_SERVICE.desc)}</ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogBody>
                <AddServiceFields idp="as-m" />
              </ResponsiveDialogBody>
              <ResponsiveDialogFooter>
                <ResponsiveDialogClose asChild>
                  <Button variant="outline">{L(C.cancel)}</Button>
                </ResponsiveDialogClose>
                <ResponsiveDialogClose asChild>
                  <Button>{L(ADD_SERVICE.send)}</Button>
                </ResponsiveDialogClose>
              </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
          <ResponsiveDialog kind="dialog">
            <ResponsiveDialogTrigger asChild>
              <Button variant="outline">{L({ ar: 'ألغِ الحجز · تلقائي', en: 'Cancel booking · auto' })}</Button>
            </ResponsiveDialogTrigger>
            <ResponsiveDialogContent>
              <ResponsiveDialogHeader>
                <ResponsiveDialogTitle>{L({ ar: 'تلغي حجز عمر باوزير؟', en: 'Cancel Omar Bawazir’s booking?' })}</ResponsiveDialogTitle>
                <ResponsiveDialogDescription>
                  {L({ ar: 'موعده الأحد 4 رجب 2:00 م. نبلّغه بالإلغاء وينفتح الوقت لغيره.', en: 'His slot is Sun 4 Rajab, 2:00 PM. We’ll tell him and free the slot.' })}
                </ResponsiveDialogDescription>
              </ResponsiveDialogHeader>
              <ResponsiveDialogFooter>
                <ResponsiveDialogClose asChild>
                  <Button variant="outline">{L({ ar: 'لا، خلّه', en: 'No, keep it' })}</Button>
                </ResponsiveDialogClose>
                <ResponsiveDialogClose asChild>
                  <Button variant="destructive">{L({ ar: 'إيه، ألغِ الحجز', en: 'Yes, cancel it' })}</Button>
                </ResponsiveDialogClose>
              </ResponsiveDialogFooter>
            </ResponsiveDialogContent>
          </ResponsiveDialog>
        </Demo>
      </Section>

      <Section id="dropdown-menu" title="Dropdown Menu · Menu Item" figma="17:351 · 17:232 · portal B 2021:4257 (EN 2023:12695) · 2033:5244 (EN 2037:17999)" code='ui/dropdown-menu.jsx · align="end" · nabdi/responsive-dialog ResponsiveMenu'>
        <Demo label={L({ ar: 'قائمة ⋯ لصف الخدمة · قائمة ⋯ لصف الزيارة', en: 'Service row ⋯ menu · Visit row ⋯ menu' })}>
          <DropdownMenu>
            <SimpleTooltip label={L({ ar: 'خيارات الخدمة', en: 'Service options' })}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={L({ ar: 'خيارات الخدمة', en: 'Service options' })}>
                  <Icon name="more" size={16} />
                </Button>
              </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <Icon name="eye" size={16} />
                {L({ ar: 'افتح التفاصيل', en: 'Open details' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="edit-2" size={16} />
                {L({ ar: 'عدّل السعر', en: 'Edit price' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="eye-slash" size={16} />
                {L({ ar: 'اخفِ الخدمة', en: 'Hide service' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="clipboard-text" size={16} />
                {L({ ar: 'شوف السجل', en: 'View log' })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <SimpleTooltip label={L({ ar: 'خيارات الزيارة', en: 'Visit options' })}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={L({ ar: 'خيارات الزيارة', en: 'Visit options' })}>
                  <Icon name="more" size={16} />
                </Button>
              </DropdownMenuTrigger>
            </SimpleTooltip>
            <DropdownMenuContent>
              <DropdownMenuItem>
                <Icon name="eye" size={16} />
                {L({ ar: 'افتح الزيارة', en: 'Open visit' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="arrow-swap-horizontal" size={16} />
                {L({ ar: 'بدّل الممارس', en: 'Change practitioner' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="send-2" size={16} />
                {L({ ar: 'أرسل رابط التتبع', en: 'Send tracking link' })}
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Icon name="close-circle" size={16} />
                {L({ ar: 'ألغِ الزيارة', en: 'Cancel visit' })}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ResponsiveMenu
            mode="mobile"
            title={<bdi>NB-HV-4821</bdi>}
            trigger={
              <Button variant="outline" size="sm">
                {L({ ar: 'قائمة الزيارة · جوال (صفوف 48)', en: 'Visit menu · mobile (48 rows)' })}
              </Button>
            }
            items={[
              { key: 'open', icon: 'eye', label: L({ ar: 'افتح الزيارة', en: 'Open visit' }) },
              { key: 'swap', icon: 'arrow-swap-horizontal', label: L({ ar: 'بدّل الممارس', en: 'Change practitioner' }) },
              { key: 'link', icon: 'send-2', label: L({ ar: 'أرسل رابط التتبع', en: 'Send tracking link' }) },
              { key: 'cancel', icon: 'close-circle', label: L({ ar: 'ألغِ الزيارة', en: 'Cancel visit' }) },
            ]}
          />
        </Demo>
      </Section>

      <Section id="command" title="Command" figma="18:396 · placeholder = Portal Header search (A 37:17795 / EN 41:20130)" code="ui/command.jsx · CommandDialog (⌘K)">
        <Demo className="items-start">
          <div className="w-[360px] overflow-hidden rounded-md border border-border shadow-md">
            <Command>
              <CommandInput placeholder={L({ ar: 'دوّر على مريض، حجز أو فاتورة', en: 'Search patients or bookings' })} />
              <CommandList>
                <CommandEmpty>{L({ ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' })}</CommandEmpty>
                <CommandGroup heading={L({ ar: 'المرضى', en: 'Patients' })}>
                  <CommandItem>
                    <Icon name="user" size={16} />
                    {L({ ar: 'محمد القحطاني', en: 'Mohammed Al-Qahtani' })}
                  </CommandItem>
                  <CommandItem>
                    <Icon name="user" size={16} />
                    {L({ ar: 'لمى السبيعي', en: 'Lama Al-Subaie' })}
                  </CommandItem>
                </CommandGroup>
                <CommandGroup heading={L({ ar: 'الحجوزات والحالات', en: 'Bookings and cases' })}>
                  <CommandItem>
                    <Icon name="calendar-2" size={16} />
                    <bdi>NB-B-4821</bdi>
                  </CommandItem>
                  <CommandItem>
                    <Icon name="task" size={16} />
                    <bdi>NB-C-2207</bdi>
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
          <CommandDialog
            open={cmdOpen}
            onOpenChange={setCmdOpen}
            title={L({ ar: 'البحث', en: 'Search' })}
            description={L({ ar: 'دوّر على مريض، حجز أو فاتورة', en: 'Search patients or bookings' })}
          >
            <CommandInput placeholder={L({ ar: 'دوّر على مريض، حجز أو فاتورة', en: 'Search patients or bookings' })} />
            <CommandList>
              <CommandEmpty>{L({ ar: 'ما لقينا شي يطابق بحثك', en: 'Nothing matches your search' })}</CommandEmpty>
              <CommandGroup heading={L({ ar: 'المرضى', en: 'Patients' })}>
                <CommandItem onSelect={() => setCmdOpen(false)}>
                  <Icon name="user" size={16} />
                  {L({ ar: 'محمد القحطاني', en: 'Mohammed Al-Qahtani' })}
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </CommandDialog>
        </Demo>
      </Section>

      {/* ---------------- Shell ---------------- */}
      <Section id="breadcrumb" title="Breadcrumb" figma="24:218 · portal A 37:17795 / EN 41:20130" code="ui/breadcrumb.jsx">
        <Breadcrumb hideBelowMd={false}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#breadcrumb">{L({ ar: 'الرئيسية', en: 'Home' })}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#breadcrumb">{L({ ar: 'الحجوزات', en: 'Bookings' })}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {L({ ar: 'الحالة', en: 'Case' })} <bdi>NB-C-2207</bdi>
              </BreadcrumbPage>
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
          <SidebarItem icon="category" label={L({ ar: 'الرئيسية', en: 'Home' })} />
          <SidebarItem icon="calendar-2" label={L({ ar: 'الحجوزات', en: 'Bookings' })} count={4} active />
          <SidebarItem icon="routing-2" label={L({ ar: 'الرعاية المنزلية', en: 'Home care' })} count={3} />
        </div>
      </Section>

      <Section id="rail-item" title="Rail Item" figma="27:235" code="nabdi/rail-item.jsx · tooltip on the logical end">
        <div className="flex w-16 flex-col items-center gap-0.5 rounded-xl border border-sidebar-border bg-sidebar p-3">
          <RailItem icon="category" label={L({ ar: 'الرئيسية', en: 'Home' })} />
          <RailItem icon="calendar-2" label={L({ ar: 'الحجوزات', en: 'Bookings' })} active />
          <RailItem icon="routing-2" label={L({ ar: 'الرعاية المنزلية', en: 'Home care' })} />
        </div>
      </Section>

      <Section id="dashboard-header" title="Dashboard Header" figma="28:889" code="nabdi/dashboard-header.jsx">
        <Frame label="1184">
          <DashboardHeader sticky={false} crumbs={[{ label: L({ ar: 'الرئيسية', en: 'Home' }), href: '/' }, { label: L({ ar: 'الحجوزات', en: 'Bookings' }) }]} />
        </Frame>
      </Section>

      {/* ---------------- Page patterns & widgets ---------------- */}
      <Section id="filter-bar" title="Filter Bar" figma="42:695 · portal A 18:6159 (EN 33:13112)" code="nabdi/filter-bar.jsx">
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

      <Section id="order-summary" title="Order Summary · Case plan" figma="37:445 · portal A Case draft 37:17795 (EN 41:20130)" code="nabdi/order-summary.jsx · money in halalas · VAT inside the price">
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 shadow-sm">
            <header className="flex flex-col gap-1">
              <h3 className="type-title text-foreground">{L({ ar: 'خطة العلاج', en: 'Treatment plan' })}</h3>
              <p className="type-body-sm text-muted-foreground">
                <bdi>NB-C-2207</bdi> · {L({ ar: 'محمد القحطاني', en: 'Mohammed Al-Qahtani' })}
              </p>
            </header>
            <ul className="flex flex-col divide-y divide-border">
              {PLAN.map((l) => (
                <li key={l.key} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="type-label-sm text-foreground">{L(l.title)}</span>
                    <span className="type-caption text-muted-foreground">{L(l.meta)}</span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-0.5">
                    <bdi className="type-label-sm tabular-nums text-foreground">{formatMoney(l.qty * l.unit, locale)}</bdi>
                    <span className="type-caption tabular-nums text-muted-foreground">
                      {l.qty} × <bdi>{formatMoney(l.unit, locale)}</bdi>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-4 rounded-lg bg-muted px-4 py-3">
              <span className="type-label text-foreground">{L({ ar: 'إجمالي الخطة · 11 جلسة وخدمة', en: 'Plan total · 11 sessions & services' })}</span>
              <bdi className="type-title tabular-nums text-foreground">{formatMoney(PLAN_TOTAL, locale)}</bdi>
            </div>
          </section>
          <OrderSummary
            title={L({ ar: 'وش بيوصلك', en: 'What you’ll earn' })}
            subtotal={netFromGross(PLAN_TOTAL)}
            showDelivery={false}
            coupon={<SummaryBox lines={earnings} />}
            ctaLabel={L({ ar: 'أرسل الخطة للمريض', en: 'Send plan to patient' })}
            ctaIcon="send-2"
            note={L({ ar: 'ينزل في تسويتك الأسبوعية، كل جلسة بعد ما يأكدها المريض برمزه.', en: 'Paid in your weekly settlement, each session once the patient confirms it with their code.' })}
            className="lg:sticky lg:top-6"
          />
        </div>
      </Section>

      {/* ---------------- Portal patterns ---------------- */}
      <Section id="portal-patterns" title="Portal patterns" figma="A 37:18441 · 37:18474 · C 2030:8652 (EN 2031:29180) · A 17:5726" code="src/components/portal/{summary-box,rating,channel-rows,section-nav,action-row}.jsx">
        <Demo label={L({ ar: 'SummaryBox · وش بيوصلك من الحالة NB-C-2207', en: 'SummaryBox · what you’ll earn on case NB-C-2207' })} className="items-start">
          <SummaryBox className="w-[352px] max-w-full" lines={earnings} />
        </Demo>

        <Demo label="Rating (amber, never gold)" className="items-start gap-8">
          <span className="type-h3 text-foreground">
            <Rating value={4.6} />
          </span>
        </Demo>

        <Demo label={L({ ar: 'ChannelRows · وين نرسل الخطة؟ (ما نرسل عن طريق التطبيق بس)', en: 'ChannelRows · where do we send the plan? (never app-only)' })} className="block">
          <ChannelRows
            className="w-[352px] max-w-full"
            legend={L({ ar: 'وين نرسل الخطة؟', en: 'Where do we send the plan?' })}
            value={channels}
            onChange={setChannels}
            channels={[
              { key: 'nabdi', label: { ar: 'تطبيق نبضي', en: 'Nabdi app' }, detail: { ar: 'يوافق ويدفع من التطبيق', en: 'Approves and pays in the app' } },
              { key: 'sms', label: { ar: 'رسالة نصية', en: 'SMS' }, detail: { ar: 'فيه رقم جوال في ملفه', en: 'Mobile number on file' } },
              { key: 'whatsapp', label: { ar: 'واتساب', en: 'WhatsApp' }, detail: { ar: 'فيه رقم جوال في ملفه', en: 'Mobile number on file' } },
              { key: 'email', label: { ar: 'الإيميل', en: 'Email' } },
            ]}
            disabled={{ email: L({ ar: 'ما عندنا بريده', en: 'No email on file' }) }}
          />
        </Demo>

        <Demo label={L({ ar: 'SectionNav · أقسام بيانات المنشأة · كرت من 1024، Select تحتها', en: 'SectionNav · Settings sections · card ≥1024, Select below' })} className="block">
          <SectionNav
            className="w-[272px]"
            value={section}
            onValueChange={setSection}
            items={[
              { key: 'facility', icon: 'hospital', label: L({ ar: 'معلومات المنشأة', en: 'Facility info' }) },
              { key: 'branches', icon: 'location', label: L({ ar: 'الفروع', en: 'Branches' }) },
              { key: 'clinics', icon: 'health', label: L({ ar: 'العيادات والتخصصات', en: 'Clinics & specialties' }) },
              { key: 'users', icon: 'profile-2-user', label: L({ ar: 'المستخدمون والصلاحيات', en: 'Users & permissions' }) },
              { key: 'contract', icon: 'document-text', label: L({ ar: 'العقد والعمولة', en: 'Contract & commission' }) },
              { key: 'bank', icon: 'wallet-money', label: L({ ar: 'الحساب البنكي والتحصيل', en: 'Bank & collection' }) },
              { key: 'notifications', icon: 'notification', label: L({ ar: 'الإشعارات', en: 'Notifications' }) },
              { key: 'channels', icon: 'calendar-1', label: L({ ar: 'قنوات الحجز', en: 'Booking channels' }) },
            ]}
          />
        </Demo>

        <Demo label={L({ ar: 'ActionRow · اعتذار · قبول (الأساسي على اليمين)', en: 'ActionRow · Decline · Accept (primary rightmost)' })} className="block">
          <ActionRow showFrom="all">
            <Button variant="outline">{L({ ar: 'اعتذار', en: 'Decline' })}</Button>
            <Button>
              <Icon name="tick-circle" size={16} />
              {L({ ar: 'قبول', en: 'Accept' })}
            </Button>
          </ActionRow>
        </Demo>
      </Section>
    </div>
  )
}
