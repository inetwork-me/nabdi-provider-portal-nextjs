'use client'

// v1.1 DS components (#1–#8): File Upload + File Row, Photo Tile + Logo Tile, Tabs Segmented with a disabled reason,
// Copy Field, Rating Stars, Icon/unlock + Icon/gallery-add, Multi-select (+ Content), Date Field Display=Long.
// Component copy comes from messages (common.*); only demo data and row captions are inline.
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Section, Demo, useL } from './kit'
import { Icon } from '@/components/icons'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { FileUpload, FileRow } from '@/components/nabdi/file-upload'
import { PhotoTile, PhotoStrip } from '@/components/nabdi/photo-tile'
import { LogoTile } from '@/components/nabdi/logo-tile'
import { CopyField } from '@/components/nabdi/copy-field'
import { RatingStars } from '@/components/nabdi/rating-stars'
import { MultiSelect } from '@/components/nabdi/multi-select'
import { DateField } from '@/components/nabdi/date-field'
import { notify } from '@/components/nabdi/notify'
import { FIXTURE_TODAY } from '@/lib/dates'

const FILE = { name: 'bank-letter.pdf', size: 2.4 * 1024 * 1024, type: 'application/pdf' }

export function FileUploadSection() {
  const L = useL()
  const [file, setFile] = useState(null)
  const [file2, setFile2] = useState(null)
  return (
    <Section id="file-upload" title={L({ ar: 'رفع ملف', en: 'File Upload' })} figma="132:503 · 132:504" code="nabdi/file-upload.jsx">
      <Demo label="Style=Dropzone · md — Default (live: drop or pick; PDF/JPG/PNG ≤ 5 MB) · Drag over · Error (type) · Error (size)">
        <div className="grid w-full gap-4 md:grid-cols-2 xl:grid-cols-4">
          <FileUpload value={file} onChange={setFile} />
          <FileUpload demoState="drag" />
          <FileUpload error="type" />
          <FileUpload error="size" />
        </div>
      </Demo>
      <Demo label="Style=Dropzone · xl (phones)">
        <div className="grid w-full gap-4 md:grid-cols-3">
          <FileUpload size="xl" className="max-w-[342px]" />
          <FileUpload size="xl" demoState="drag" className="max-w-[342px]" />
          <FileUpload size="xl" error="type" className="max-w-[342px]" />
        </div>
      </Demo>
      <Demo label="Style=Button · md / xl — Default (live) · Error">
        <div className="grid w-full gap-6 md:grid-cols-4">
          <FileUpload variant="button" value={file2} onChange={setFile2} />
          <FileUpload variant="button" error="type" />
          <FileUpload variant="button" size="xl" />
          <FileUpload variant="button" size="xl" error="type" />
        </div>
      </Demo>
      <Demo label="File Row · md — Uploading 60% · Uploaded · Error">
        <div className="grid w-full gap-4 md:grid-cols-3">
          <FileRow file={FILE} state="uploading" progress={60} onCancel={() => {}} />
          <FileRow file={FILE} onRemove={() => {}} />
          <FileRow file={FILE} state="error" onRetry={() => {}} onRemove={() => {}} />
        </div>
      </Demo>
      <Demo label="File Row · xl">
        <div className="grid w-full gap-4 md:grid-cols-3">
          <FileRow size="xl" file={FILE} state="uploading" progress={60} onCancel={() => {}} />
          <FileRow size="xl" file={FILE} onRemove={() => {}} />
          <FileRow size="xl" file={FILE} state="error" onRetry={() => {}} onRemove={() => {}} />
        </div>
      </Demo>
    </Section>
  )
}

export function PhotoLogoSection() {
  const L = useL()
  const [photos, setPhotos] = useState([{ key: 'p1' }, { key: 'p2' }, { key: 'p3' }, { key: 'p4' }, { key: 'p5' }])
  const tp = useTranslations('common.photo')
  const t = { remove: tp('remove'), main: tp('main') }
  const menuFor = (p, i) => [
    { key: 'main', label: t.main, icon: 'gallery', disabled: i === 0, onSelect: () => setPhotos((ps) => [ps[i], ...ps.filter((_, j) => j !== i)]) },
    { key: 'remove', label: t.remove, icon: 'trash', variant: 'destructive', onSelect: () => setPhotos((ps) => ps.filter((_, j) => j !== i)) },
  ]
  return (
    <>
      <Section id="photo-tile" title={L({ ar: 'مربع الصورة', en: 'Photo Tile' })} figma="134:764" code="nabdi/photo-tile.jsx">
        <Demo label="Type=Photo — Default · Hover · Focus  |  Type=Add — Default · Hover · Focus">
          <PhotoTile menu={menuFor({}, 1)} />
          <PhotoTile menu={menuFor({}, 1)} demoState="hover" />
          <PhotoTile menu={menuFor({}, 1)} demoState="focus" />
          <PhotoTile type="add" onAdd={() => {}} />
          <PhotoTile type="add" onAdd={() => {}} demoState="hover" />
          <PhotoTile type="add" onAdd={() => {}} demoState="focus" />
        </Demo>
        <Demo label="PhotoStrip (live, max 8): 1440 one row · 768 six per row · 390 four per row (tile 72)">
          <PhotoStrip photos={photos} menuFor={menuFor} onPick={() => setPhotos((ps) => [...ps, { key: `p${Date.now()}` }])} />
        </Demo>
      </Section>
      <Section id="logo-tile" title={L({ ar: 'مربع الشعار', en: 'Logo Tile' })} figma="134:765" code="nabdi/logo-tile.jsx">
        <Demo label="Size=72 — Filled · Empty">
          <div className="flex flex-wrap gap-10">
            <LogoTile size={72} onPick={() => {}} onRemove={() => {}} />
            <LogoTile size={72} empty onPick={() => {}} />
          </div>
        </Demo>
        <Demo label="Size=64 (≤ 768, 44 px buttons) — Filled · Empty">
          <div className="flex flex-wrap gap-10">
            <LogoTile size={64} onPick={() => {}} onRemove={() => {}} />
            <LogoTile size={64} empty onPick={() => {}} />
          </div>
        </Demo>
      </Section>
    </>
  )
}

export function SegmentedReasonSection() {
  const L = useL()
  const [scope, setScope] = useState('mine')
  const title = L({ ar: 'الإشعارات تنطبق على', en: 'Notifications apply to' })
  const mine = L({ ar: 'لي', en: 'Me' })
  const all = L({ ar: 'للمنشأة كلها', en: 'Whole facility' })
  return (
    <Section id="tabs-two-option" title={L({ ar: 'خيارين (تبويبات مقسّمة)', en: 'Two-option toggle (Tabs Segmented)' })} figma="134:900 · 135:1758" code="ui/tabs.jsx · disabledReason">
      <Demo label={L({ ar: 'مدير النظام', en: 'System admin' })}>
        <div className="flex flex-col gap-2 rounded-xl bg-background p-4">
          <span className="type-label text-foreground">{title}</span>
          <Tabs value={scope} onValueChange={setScope}>
            <TabsList aria-label={title}>
              <TabsTrigger value="mine">{mine}</TabsTrigger>
              <TabsTrigger value="facility">{all}</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </Demo>
      <Demo label={L({ ar: 'موظف بدون صلاحية: «للمنشأة كلها» مقفل (ركّز عليه يطلع السبب)', en: 'Staff without permission: “Whole facility” locked (focus it to see why)' })}>
        <div className="flex flex-col gap-2 rounded-xl bg-background p-4">
          <span className="type-label text-foreground">{title}</span>
          <Tabs value="mine">
            <TabsList aria-label={title}>
              <TabsTrigger value="mine">{mine}</TabsTrigger>
              <TabsTrigger value="facility" disabledReason={L({ ar: 'هذي لمدير النظام بس', en: 'Only the system admin can change this' })}>
                {all}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
      </Demo>
    </Section>
  )
}

export function CopyFieldSection() {
  const L = useL()
  const url = 'https://nabdi.sa/p/al-salam-aziziyah'
  const toast = () => notify.success(L({ ar: 'انتسخ الرابط', en: 'Link copied' }))
  return (
    <Section id="copy-field" title={L({ ar: 'حقل نسخ', en: 'Copy Field' })} figma="133:597" code="nabdi/copy-field.jsx">
      <Demo label="Size=default · xl (click: Copied ~2 s + toast)">
        <div className="grid w-full gap-4 md:grid-cols-2">
          <CopyField value={url} onCopied={toast} className="max-w-[400px]" />
          <CopyField value={url} size="xl" onCopied={toast} className="max-w-[342px]" />
        </div>
      </Demo>
    </Section>
  )
}

export function RatingStarsSection() {
  const L = useL()
  return (
    <Section id="rating-stars" title={L({ ar: 'نجوم التقييم', en: 'Rating Stars' })} figma="134:766" code="nabdi/rating-stars.jsx">
      {[12, 16, 20].map((size) => (
        <Demo key={size} label={`Size=${size} · Value=5 | 4.6 | 3 · Show value off / on`}>
          <div className="flex flex-wrap items-center gap-8">
            {[5, 4.6, 3].map((v) => (
              <RatingStars key={v} value={v} size={size} />
            ))}
            {[5, 4.6, 3].map((v) => (
              <RatingStars key={`v${v}`} value={v} size={size} showValue />
            ))}
          </div>
        </Demo>
      ))}
    </Section>
  )
}

export function V11IconsSection() {
  const L = useL()
  return (
    <Section id="icons-v11" title={L({ ar: 'أيقونات جديدة', en: 'New icons' })} figma="131:129 · 131:141" code="icons.jsx">
      <Demo label="Icon/unlock · Icon/gallery-add">
        {['unlock', 'gallery-add'].map((n) => (
          <span key={n} className="flex items-center gap-2 rounded-md border border-border px-3 py-2">
            <Icon name={n} size={20} />
            <code className="type-caption text-muted-foreground" dir="ltr">{n}</code>
          </span>
        ))}
      </Demo>
    </Section>
  )
}

export function MultiSelectSection() {
  const L = useL()
  const options = [
    { value: 'aziziyah', label: L({ ar: 'العزيزية', en: 'Aziziyah' }) },
    { value: 'naseem', label: L({ ar: 'النسيم', en: 'Al Naseem' }) },
    { value: 'malqa', label: L({ ar: 'الملقا', en: 'Al Malqa' }) },
    { value: 'rawdah', label: L({ ar: 'الروضة', en: 'Al Rawdah' }) },
  ]
  const [live, setLive] = useState(['aziziyah', 'naseem'])
  const all = options.map((o) => o.value)
  const W = 'w-[240px]'
  return (
    <Section id="multi-select" title={L({ ar: 'اختيار متعدد', en: 'Multi-select' })} figma="133:598 · 133:599" code="nabdi/multi-select.jsx">
      <Demo label="Live (≥ 768 popover, ticks apply at once · < 768 Bottom Sheet, «Apply (n)» commits)">
        <MultiSelect options={options} value={live} onChange={setLive} className="w-[320px] max-w-full" aria-label={L({ ar: 'الفروع', en: 'Branches' })} />
      </Demo>
      {['default', 'xl'].map((size) => (
        <Demo key={size} label={`Size=${size} — Placeholder · One · Many · Overflow · Disabled · Invalid`}>
          <MultiSelect size={size} options={options} value={[]} className={W} aria-label="placeholder" />
          <MultiSelect size={size} options={options} value={['aziziyah']} className={W} aria-label="one" />
          <MultiSelect size={size} options={options} value={['aziziyah', 'naseem']} className={W} aria-label="many" />
          <MultiSelect size={size} options={options} value={all} className={W} aria-label="overflow" />
          <MultiSelect size={size} options={options} value={['aziziyah']} disabled className={W} aria-label="disabled" />
          <MultiSelect size={size} options={options} value={[]} invalid className={W} aria-label="invalid" />
        </Demo>
      ))}
    </Section>
  )
}

export function DateFieldLongSection() {
  const L = useL()
  const [d, setD] = useState('2026-12-02')
  const label = L({ ar: 'من', en: 'From' })
  return (
    <Section id="date-field-long" title={L({ ar: 'حقل التاريخ: عرض طويل', en: 'Date Field · Display=Long' })} figma="10:174" code="nabdi/date-field.jsx · display">
      <Demo label="Display=Short · Long (Hijri, live) — md / xl">
        <DateField value={d} onChange={setD} today={FIXTURE_TODAY} aria-label={label} className="w-[200px]" />
        <DateField value={d} onChange={setD} today={FIXTURE_TODAY} display="long" calendar="hijri" aria-label={label} className="w-auto" />
        <DateField value={d} onChange={setD} today={FIXTURE_TODAY} display="long" calendar="hijri" size="xl" aria-label={label} className="w-auto" />
      </Demo>
      <Demo label="Display=Long · Gregorian">
        <DateField value="2026-11-26" today={FIXTURE_TODAY} display="long" calendar="gregorian" aria-label={label} className="w-auto" />
      </Demo>
    </Section>
  )
}

export function ShowcaseG() {
  return (
    <>
      <FileUploadSection />
      <PhotoLogoSection />
      <SegmentedReasonSection />
      <CopyFieldSection />
      <RatingStarsSection />
      <V11IconsSection />
      <MultiSelectSection />
      <DateFieldLongSection />
    </>
  )
}
