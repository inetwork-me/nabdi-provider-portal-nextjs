'use client'

// Owned by builder agent A: Actions, badges, inputs, selection, dates.
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { FIXTURE_TODAY, addDays } from '@/lib/dates'
import { sar } from '@/lib/money'
import { Icon } from '@/components/icons'
import { Section, Demo, useL } from '@/components/ds-showcase/kit'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Kbd } from '@/components/ui/kbd'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectContentStatic,
  SelectItem,
  SelectItemStatic,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'
import { PriceTag } from '@/components/nabdi/price-tag'
import { RadioCard } from '@/components/nabdi/radio-card'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { SearchInput } from '@/components/nabdi/search-input'
import { CurrencyInput } from '@/components/nabdi/currency-input'
import { PhoneInput } from '@/components/nabdi/phone-input'
import { CouponInput } from '@/components/nabdi/coupon-input'
import { PasswordInput } from '@/components/nabdi/password-input'
import { Calendar } from '@/components/nabdi/calendar'
import { CalendarSwitch } from '@/components/nabdi/calendar-switch'
import { DatePickerPanel } from '@/components/nabdi/date-picker'
import { DateField } from '@/components/nabdi/date-field'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'

const BUTTON_VARIANTS = ['default', 'gradient', 'secondary', 'outline', 'ghost', 'destructive', 'link', 'offer']
const BUTTON_SIZES = ['sm', 'default', 'lg', 'xl']
const ICON_SIZES = ['icon-sm', 'icon', 'icon-lg', 'icon-xl']
const BADGE_VARIANTS = ['primary', 'secondary', 'outline', 'success', 'warning', 'info', 'destructive', 'offer', 'sale']

const C = {
  bookNow: { ar: 'احجز الحين', en: 'Book now' },
  add: { ar: 'أضف', en: 'Add' },
  confirmed: { ar: 'مؤكد', en: 'Confirmed' },
  mobile: { ar: 'رقم الجوال', en: 'Mobile number' },
  fullName: { ar: 'الاسم الكامل', en: 'Full name' },
  fullNameValue: { ar: 'سارة القحطاني', en: 'Sara Al-Qahtani' },
  fullNameShort: { ar: 'سارة', en: 'Sara' },
  fullNameHelp: { ar: 'زي ما هو مكتوب في الهوية.', en: 'As it appears on your national ID or Iqama.' },
  fullNameError: { ar: 'اكتب اسمك الكامل زي ما هو في الهوية.', en: 'Enter your full name as it appears on your ID.' },
  enterName: { ar: 'اكتب اسمك', en: 'Enter your name' },
  note: { ar: 'اكتب ملاحظاتك هنا...', en: 'Add a note for the doctor...' },
  chooseClinic: { ar: 'اختر العيادة', en: 'Choose a clinic' },
  remind: { ar: 'ذكّرني قبلها بيوم', en: 'Remind me a day before' },
  remindDesc: { ar: 'برسالة نصية وواتساب.', en: 'By SMS and WhatsApp.' },
  payClinic: { ar: 'الدفع في العيادة', en: 'Pay at the clinic' },
  payClinicDesc: { ar: 'كاش أو مدى أو بطاقة عند الوصول.', en: 'Cash, mada or card on arrival.' },
  offers: { ar: 'تنبيهات العروض', en: 'Offer notifications' },
  offersDesc: { ar: 'وصلك العروض الذهبية أول بأول.', en: 'Get gold deals first.' },
  homeVisit: { ar: 'زيارة منزلية', en: 'Home visit' },
  homeVisitDesc: { ar: 'الطبيب يجيك البيت · من 199 ر.س', en: 'A doctor comes to you · from SAR 199' },
  deliveryDate: { ar: 'تاريخ التوصيل', en: 'Delivery date' },
  expiry: { ar: 'تاريخ انتهاء التشغيلة', en: 'Batch expiry date' },
}
const CLINICS = [
  { value: 'general', ar: 'الطب العام', en: 'General medicine' },
  { value: 'dental', ar: 'عيادة الأسنان', en: 'Dental clinic' },
  { value: 'derma', ar: 'الجلدية', en: 'Dermatology' },
  { value: 'eye', ar: 'عيادة العيون', en: 'Eye clinic' },
  { value: 'peds', ar: 'الأطفال', en: 'Pediatrics' },
]
const STATES = ['Default', 'Hover', 'Focus', 'Disabled', 'Loading']
const INPUT_STATES = ['Placeholder', 'Filled', 'Focus', 'Disabled', 'Invalid']
const SELECTED = addDays(FIXTURE_TODAY, 1) // 29 Jumada II 1448 = 9 Dec 2026, as in Figma

function stateProps(state) {
  if (state === 'Hover') return { 'data-demo': 'hover' }
  if (state === 'Focus') return { 'data-demo': 'focus' }
  if (state === 'Disabled') return { disabled: true }
  if (state === 'Loading') return { loading: true }
  return {}
}
function inputStateProps(state, filledValue) {
  if (state === 'Filled') return { defaultValue: filledValue }
  if (state === 'Focus') return { 'data-demo': 'focus' }
  if (state === 'Disabled') return { disabled: true }
  if (state === 'Invalid') return { defaultValue: filledValue, 'aria-invalid': true }
  return {}
}

/* ---------------- Actions ---------------- */

function ButtonSection() {
  const l = useL()
  return (
    <Section id="button" title="Button" figma="6:2050" code="ui/button.jsx">
      {BUTTON_VARIANTS.map((v) => (
        <Demo key={v} label={`variant="${v}" · states (size default)`}>
          {STATES.map((s) => (
            <Button key={s} variant={v} {...stateProps(s)}>
              {l(C.bookNow)}
            </Button>
          ))}
        </Demo>
      ))}
      {BUTTON_VARIANTS.map((v) => (
        <Demo key={v} label={`variant="${v}" · sizes sm 32 · default 36 · lg 40 · xl 48 (with icon start / end)`}>
          {BUTTON_SIZES.map((s) => (
            <Button key={s} variant={v} size={s}>
              {l(C.bookNow)}
            </Button>
          ))}
          <Button variant={v}>
            <Icon name="add" />
            {l(C.bookNow)}
          </Button>
          <Button variant={v}>
            {l(C.bookNow)}
            <Icon name="arrow-right-2" />
          </Button>
        </Demo>
      ))}
    </Section>
  )
}

function IconButtonSection() {
  const l = useL()
  const variants = ['default', 'gradient', 'secondary', 'outline', 'ghost', 'destructive', 'offer']
  return (
    <Section id="icon-button" title="Icon Button" figma="6:2723" code="ui/button.jsx (size icon-*)">
      {variants.map((v) => (
        <Demo key={v} label={`variant="${v}" · square + round · sm/default/lg/xl · Default · Hover · Focus · Disabled`}>
          {['square', 'round'].map((shape) =>
            ICON_SIZES.map((size) =>
              ['Default', 'Hover', 'Focus', 'Disabled'].map((s) => (
                <Button
                  key={`${shape}-${size}-${s}`}
                  variant={v}
                  size={size}
                  shape={shape}
                  aria-label={l(C.add)}
                  {...stateProps(s)}
                >
                  <Icon name="add" />
                </Button>
              )),
            ),
          )}
        </Demo>
      ))}
      <Demo label="loading">
        <Button size="icon" loading aria-label={l(C.add)}>
          <Icon name="add" />
        </Button>
        <Button size="icon" variant="outline" shape="round" loading aria-label={l(C.add)}>
          <Icon name="add" />
        </Button>
      </Demo>
    </Section>
  )
}

/* ---------------- Badges & tags ---------------- */

function BadgeSection() {
  const l = useL()
  return (
    <Section id="badge" title="Badge" figma="8:146" code="ui/badge.jsx">
      {['solid', 'soft'].map((tone) => (
        <Demo key={tone} label={`tone="${tone}"`}>
          {BADGE_VARIANTS.map((v) => (
            <Badge key={v} variant={v} tone={tone}>
              {l(C.confirmed)}
            </Badge>
          ))}
        </Demo>
      ))}
      <Demo label="with icon (tick-circle 12)">
        <Badge variant="success" tone="soft">
          <Icon name="tick-circle" />
          {l(C.confirmed)}
        </Badge>
        <Badge variant="primary" tone="solid">
          <Icon name="tick-circle" />
          {l(C.confirmed)}
        </Badge>
      </Demo>
    </Section>
  )
}

function PriceTagSection() {
  return (
    <Section id="price-tag" title="Price Tag" figma="8:187" code="nabdi/price-tag.jsx">
      {['sm', 'lg'].map((size) => (
        <Demo key={size} label={`size="${size}" · price · sale · from`} className="gap-8">
          <PriceTag size={size} type="price" amount={sar(249)} />
          <PriceTag size={size} type="sale" amount={sar(199)} oldAmount={sar(249)} percent={20} />
          <PriceTag size={size} type="from" amount={sar(249)} />
        </Demo>
      ))}
    </Section>
  )
}

function KbdSection() {
  return (
    <Section id="kbd" title="Kbd" figma="8:197" code="ui/kbd.jsx">
      <Demo>
        <Kbd>⌘K</Kbd>
        <Kbd>Ctrl K</Kbd>
        <Kbd>Esc</Kbd>
        <Kbd>↵</Kbd>
      </Demo>
    </Section>
  )
}

function SpinnerSection() {
  return (
    <Section id="spinner" title="Spinner" figma="13:243" code="ui/spinner.jsx">
      <Demo label="sm 12 · default 16 · lg 20 · xl 28">
        {['sm', 'default', 'lg', 'xl'].map((s) => (
          <Spinner key={s} size={s} className="text-primary" />
        ))}
      </Demo>
    </Section>
  )
}

/* ---------------- Inputs & fields ---------------- */

function LabelSection() {
  const l = useL()
  return (
    <Section id="label" title="Label" figma="9:158" code="ui/label.jsx">
      <Demo label="Required No · Yes" className="gap-8">
        <Label>{l(C.mobile)}</Label>
        <Label required>{l(C.mobile)}</Label>
      </Demo>
    </Section>
  )
}

function FieldSection() {
  const l = useL()
  const states = ['Default', 'Invalid', 'Disabled']
  return (
    <Section id="field" title="Field" figma="9:213" code="ui/field.jsx">
      {['default', 'xl'].map((size) => (
        <Demo key={size} label={`size="${size}" · Default · Invalid · Disabled`} className="grid grid-cols-1 items-start gap-6 md:grid-cols-3">
          {states.map((s) => {
            const id = `field-${size}-${s}`
            const invalid = s === 'Invalid'
            return (
              <Field key={s} data-invalid={invalid || undefined}>
                <FieldLabel htmlFor={id} required>
                  {l(C.fullName)}
                </FieldLabel>
                <Input
                  id={id}
                  size={size}
                  defaultValue={invalid ? l(C.fullNameShort) : l(C.fullNameValue)}
                  aria-invalid={invalid || undefined}
                  disabled={s === 'Disabled'}
                  aria-describedby={`${id}-d`}
                />
                {invalid ? (
                  <FieldError id={`${id}-d`}>{l(C.fullNameError)}</FieldError>
                ) : (
                  <FieldDescription id={`${id}-d`}>{l(C.fullNameHelp)}</FieldDescription>
                )}
              </Field>
            )
          })}
        </Demo>
      ))}
    </Section>
  )
}

function InputSection() {
  const l = useL()
  return (
    <Section id="input" title="Input" figma="9:126" code="ui/input.jsx">
      {['default', 'lg', 'xl'].map((size) => (
        <Demo key={size} label={`size="${size}" · ${INPUT_STATES.join(' · ')}`} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {INPUT_STATES.map((s) => (
            <Input key={s} size={size} placeholder={l(C.enterName)} aria-label={`${l(C.enterName)} (${s})`} {...inputStateProps(s, l(C.fullNameValue))} />
          ))}
        </Demo>
      ))}
    </Section>
  )
}

function TextareaSection() {
  const l = useL()
  return (
    <Section id="textarea" title="Textarea" figma="9:147" code="ui/textarea.jsx">
      {['default', 'xl'].map((size) => (
        <Demo key={size} label={`size="${size}" · ${INPUT_STATES.join(' · ')}`} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {INPUT_STATES.map((s) => (
            <Textarea key={s} size={size} placeholder={l(C.note)} aria-label={`${l(C.note)} (${s})`} {...inputStateProps(s, l(C.note))} />
          ))}
        </Demo>
      ))}
    </Section>
  )
}

function InputGroupSection() {
  const l = useL()
  const [amount, setAmount] = useState('')
  const [q, setQ] = useState('')
  return (
    <Section id="input-group" title="Input Group" figma="10:84" code="ui/input-group.jsx + nabdi/*-input.jsx">
      {['default', 'xl'].map((size) => (
        <Demo key={size} label={`size="${size}" · Phone · Search · Currency · Password · Coupon`} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <PhoneInput size={size} />
          <SearchInput size={size} shortcut={size === 'default'} value={q} onChange={(e) => setQ(e.target.value)} />
          <CurrencyInput size={size} value={amount} onChange={(e) => setAmount(e.target.value)} />
          <PasswordInput size={size} defaultValue="nabdi2026" aria-label={l({ ar: 'كلمة المرور', en: 'Password' })} />
          <CouponInput size={size} />
        </Demo>
      ))}
      <Demo label="filled · invalid · disabled" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <CurrencyInput defaultValue="1,240.00" aria-label={l({ ar: 'المبلغ', en: 'Amount' })} />
        <PhoneInput defaultValue="55 123 4567" aria-invalid />
        <SearchInput disabled />
      </Demo>
    </Section>
  )
}

function SelectSection() {
  const l = useL()
  const [clinic, setClinic] = useState('dental')
  const items = CLINICS.map((c) => (
    <SelectItem key={c.value} value={c.value}>
      {l(c)}
    </SelectItem>
  ))
  return (
    <Section id="select" title="Select + Select Content" figma="10:125 · 17:446" code="ui/select.jsx">
      {['default', 'xl'].map((size) => (
        <Demo key={size} label={`size="${size}" · Placeholder · Filled · Open (focus look) · Disabled · Invalid`} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Select>
            <SelectTrigger size={size} aria-label={l(C.chooseClinic)}>
              <SelectValue placeholder={l(C.chooseClinic)} />
            </SelectTrigger>
            <SelectContent>{items}</SelectContent>
          </Select>
          <Select value={clinic} onValueChange={setClinic}>
            <SelectTrigger size={size} aria-label={l(C.chooseClinic)}>
              <SelectValue placeholder={l(C.chooseClinic)} />
            </SelectTrigger>
            <SelectContent>{items}</SelectContent>
          </Select>
          <Select>
            <SelectTrigger size={size} data-demo="focus" aria-label={l(C.chooseClinic)}>
              <SelectValue placeholder={l(C.chooseClinic)} />
            </SelectTrigger>
            <SelectContent>{items}</SelectContent>
          </Select>
          <Select disabled>
            <SelectTrigger size={size} aria-label={l(C.chooseClinic)}>
              <SelectValue placeholder={l(C.chooseClinic)} />
            </SelectTrigger>
            <SelectContent>{items}</SelectContent>
          </Select>
          <Select>
            <SelectTrigger size={size} aria-invalid aria-label={l(C.chooseClinic)}>
              <SelectValue placeholder={l(C.chooseClinic)} />
            </SelectTrigger>
            <SelectContent>{items}</SelectContent>
          </Select>
        </Demo>
      ))}
      <Demo label="ResponsiveSelect · Select from 768 up, Bottom Sheet (48 px rows) below 768">
        <ResponsiveSelect
          className="w-60"
          aria-label={l({ ar: 'الفرع', en: 'Branch' })}
          defaultValue="nakheel"
          options={[
            { value: 'nakheel', label: l({ ar: 'فرع النخيل', en: 'Al Nakheel branch' }) },
            { value: 'olaya', label: l({ ar: 'فرع العليا', en: 'Al Olaya branch' }) },
            { value: 'malaz', label: l({ ar: 'فرع الملز', en: 'Al Malaz branch' }) },
          ]}
        />
      </Demo>
      <Demo label="Select Content (17:446) · item highlighted + selected">
        <SelectContentStatic className="w-60">
          {CLINICS.map((c) => (
            <SelectItemStatic key={c.value} selected={c.value === 'dental'} highlighted={c.value === 'dental'}>
              {l(c)}
            </SelectItemStatic>
          ))}
        </SelectContentStatic>
      </Demo>
    </Section>
  )
}

/* ---------------- Dates ---------------- */

function DatesSection() {
  const l = useL()
  const [d1, setD1] = useState(FIXTURE_TODAY)
  const [d2, setD2] = useState()
  const [cal, setCal] = useState('hijri')
  const [single, setSingle] = useState(SELECTED)
  const [range, setRange] = useState({ from: '2026-11-30', to: '2026-12-02' })
  const fridays = (iso) => new Date(`${iso}T12:00:00Z`).getUTCDay() === 5
  return (
    <Section id="dates" title="Date Field · Date Picker · Calendar · Calendar Switch" figma="10:174 · 31:1388 · 30:1290 · 31:737" code="nabdi/date-field.jsx · date-picker.jsx · calendar.jsx · calendar-switch.jsx">
      <Demo label="Date Field (10:174) · interactive — opens the shared picker (Popover ≥ 768, Bottom Sheet below)" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DateField value={d1} onChange={setD1} today={FIXTURE_TODAY} aria-label={l(C.deliveryDate)} />
        <DateField value={d2} onChange={setD2} today={FIXTURE_TODAY} aria-label={l(C.expiry)} />
        <DateField value={d1} onChange={setD1} today={FIXTURE_TODAY} size="xl" aria-label={l(C.deliveryDate)} />
        <DateField value={d2} onChange={setD2} today={FIXTURE_TODAY} size="xl" aria-label={l(C.expiry)} />
      </Demo>
      <Demo label="Date Field states · Placeholder · Filled Hijri · Filled Gregorian · Open · Disabled · Invalid" className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <DateField today={FIXTURE_TODAY} calendar="hijri" aria-label={l(C.deliveryDate)} />
        <DateField value="2026-11-25" today={FIXTURE_TODAY} calendar="hijri" aria-label={l(C.deliveryDate)} />
        <DateField value="2026-11-26" today={FIXTURE_TODAY} calendar="gregorian" aria-label={l(C.deliveryDate)} />
        <DateField value="2026-11-25" today={FIXTURE_TODAY} calendar="hijri" data-state="open" aria-label={l(C.deliveryDate)} />
        <DateField value="2026-11-25" today={FIXTURE_TODAY} calendar="hijri" disabled aria-label={l(C.deliveryDate)} />
        <DateField today={FIXTURE_TODAY} calendar="hijri" invalid aria-label={l(C.deliveryDate)} />
      </Demo>

      <Demo label="Calendar Switch (31:737) · Active Hijri / Gregorian" className="max-w-[332px]">
        <CalendarSwitch value={cal} onValueChange={setCal} />
      </Demo>

      <Demo label="Calendar (30:1290) · Single · Hijri + Gregorian · today 28 Jumada II 1448 = 8 Dec 2026 · Fridays disabled" className="items-start gap-8">
        <Calendar className="w-[332px]" calendar="hijri" selected={single} onSelect={setSingle} today={FIXTURE_TODAY} disabled={fridays} />
        <Calendar className="w-[332px]" calendar="gregorian" selected={single} onSelect={setSingle} today={FIXTURE_TODAY} disabled={fridays} />
      </Demo>
      <Demo label="Calendar · Range · Hijri + Gregorian" className="items-start gap-8">
        <Calendar className="w-[332px]" mode="range" calendar="hijri" selected={range} onSelect={setRange} today={FIXTURE_TODAY} disabled={fridays} />
        <Calendar className="w-[332px]" mode="range" calendar="gregorian" selected={range} onSelect={setRange} today={FIXTURE_TODAY} disabled={fridays} />
      </Demo>

      <Demo label="Date Picker (31:1388) · Layout Popover · Sheet (static; the switch is the shared remembered choice)" className="items-start gap-8">
        <DatePickerPanel layout="popover" value={SELECTED} today={FIXTURE_TODAY} />
        <DatePickerPanel layout="sheet" value={SELECTED} today={FIXTURE_TODAY} className="w-[390px]" />
      </Demo>
    </Section>
  )
}

/* ---------------- Selection ---------------- */

function CheckboxSection() {
  return (
    <Section id="checkbox" title="Checkbox" figma="11:30" code="ui/checkbox.jsx">
      {[false, true, 'indeterminate'].map((checked) => (
        <Demo key={String(checked)} label={`checked=${JSON.stringify(checked)} · Default · Focus · Disabled · Invalid`} className="gap-6">
          <Checkbox checked={checked} aria-label="Default" />
          <Checkbox checked={checked} data-demo="focus" aria-label="Focus" />
          <Checkbox checked={checked} disabled aria-label="Disabled" />
          <Checkbox checked={checked} aria-invalid aria-label="Invalid" />
        </Demo>
      ))}
    </Section>
  )
}

function RadioSection() {
  return (
    <Section id="radio" title="Radio" figma="11:43" code="ui/radio-group.jsx">
      {['off', 'on'].map((v) => (
        <Demo key={v} label={`${v} · Default · Focus · Disabled · Invalid`}>
          <RadioGroup value={v === 'on' ? 'a' : ''} className="flex gap-6" aria-label={v}>
            <RadioGroupItem value="a" aria-label="Default" />
          </RadioGroup>
          <RadioGroup value={v === 'on' ? 'a' : ''} className="flex gap-6" aria-label={v}>
            <RadioGroupItem value="a" data-demo="focus" aria-label="Focus" />
          </RadioGroup>
          <RadioGroup value={v === 'on' ? 'a' : ''} className="flex gap-6" aria-label={v}>
            <RadioGroupItem value="a" disabled aria-label="Disabled" />
          </RadioGroup>
          <RadioGroup value={v === 'on' ? 'a' : ''} className="flex gap-6" aria-label={v}>
            <RadioGroupItem value="a" aria-invalid aria-label="Invalid" />
          </RadioGroup>
        </Demo>
      ))}
    </Section>
  )
}

function RadioCardSection() {
  const l = useL()
  const [v, setV] = useState('home')
  return (
    <Section id="radio-card" title="Radio Card" figma="11:183" code="nabdi/radio-card.jsx">
      <Demo label="Selected No · Yes (static)" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <RadioGroup value="" aria-label={l(C.homeVisit)}>
          <RadioCard value="home" icon="home-2" title={l(C.homeVisit)} description={l(C.homeVisitDesc)} />
        </RadioGroup>
        <RadioGroup value="home" aria-label={l(C.homeVisit)}>
          <RadioCard value="home" icon="home-2" title={l(C.homeVisit)} description={l(C.homeVisitDesc)} />
        </RadioGroup>
      </Demo>
      <Demo label="interactive · text-only (as Supply uses it)" className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <RadioGroup value={v} onValueChange={setV} className="contents" aria-label={l(C.payClinic)}>
          <RadioCard value="home" title={l(C.homeVisit)} description={l(C.homeVisitDesc)} />
          <RadioCard value="clinic" title={l(C.payClinic)} description={l(C.payClinicDesc)} />
        </RadioGroup>
      </Demo>
    </Section>
  )
}

function SwitchSection() {
  const [on, setOn] = useState(true)
  return (
    <Section id="switch" title="Switch" figma="11:68" code="ui/switch.jsx">
      {['default', 'sm'].map((size) => (
        <Demo key={size} label={`size="${size}" · Off / On · Default · Focus · Disabled (mirrors under dir=rtl)`} className="gap-6">
          <Switch size={size} checked={false} aria-label="Off" />
          <Switch size={size} checked={false} data-demo="focus" aria-label="Off focus" />
          <Switch size={size} checked={false} disabled aria-label="Off disabled" />
          <Switch size={size} checked aria-label="On" />
          <Switch size={size} checked data-demo="focus" aria-label="On focus" />
          <Switch size={size} checked disabled aria-label="On disabled" />
          <Switch size={size} checked={on} onCheckedChange={setOn} aria-label="Interactive" />
        </Demo>
      ))}
    </Section>
  )
}

function ChoiceRowSection() {
  const l = useL()
  const [remind, setRemind] = useState(true)
  const [pay, setPay] = useState('clinic')
  const [offers, setOffers] = useState(true)
  return (
    <Section id="choice-row" title="Choice Row" figma="11:148" code="nabdi/choice-row.jsx">
      <div className="grid grid-cols-1 gap-x-10 gap-y-4 md:grid-cols-2">
        <ChoiceRow control="checkbox" label={l(C.remind)} description={l(C.remindDesc)} checked={false} />
        <ChoiceRow control="checkbox" label={l(C.remind)} description={l(C.remindDesc)} checked={remind} onCheckedChange={setRemind} />
        <RadioGroup value="" aria-label={l(C.payClinic)}>
          <ChoiceRow control="radio" value="clinic" label={l(C.payClinic)} description={l(C.payClinicDesc)} />
        </RadioGroup>
        <RadioGroup value={pay} onValueChange={setPay} aria-label={l(C.payClinic)}>
          <ChoiceRow control="radio" value="clinic" label={l(C.payClinic)} description={l(C.payClinicDesc)} />
        </RadioGroup>
        <ChoiceRow control="switch" label={l(C.offers)} description={l(C.offersDesc)} checked={false} />
        <ChoiceRow control="switch" label={l(C.offers)} description={l(C.offersDesc)} checked={offers} onCheckedChange={setOffers} />
        <ChoiceRow control="checkbox" label={l(C.remind)} description={l(C.remindDesc)} checked disabled />
      </div>
    </Section>
  )
}

export function ShowcaseA() {
  return (
    <div className={cn('flex flex-col')}>
      <ButtonSection />
      <IconButtonSection />
      <BadgeSection />
      <PriceTagSection />
      <KbdSection />
      <LabelSection />
      <FieldSection />
      <InputSection />
      <TextareaSection />
      <InputGroupSection />
      <SelectSection />
      <DatesSection />
      <CheckboxSection />
      <RadioSection />
      <RadioCardSection />
      <SwitchSection />
      <ChoiceRowSection />
      <SpinnerSection />
    </div>
  )
}
