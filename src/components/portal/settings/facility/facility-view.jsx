'use client'

// Facility info (AR 2019:55 / 768 2019:925 · EN 2031:8469 / 2031:9596; map Pass A "Facility info", §7.9, Q32–Q34, Q37,
// Q47). Section head (no actions) · Nabdi profile card (logo tile 64 · name · «مستشفى عام · 3 فروع · 27 عيادة» · 5
// stars + «4.6 · 1,284 تقييم» + Badge «موثّق من نبضي» · Outline sm «شوف ملفك في نبضي» → the public profile, new tab) ·
// Basic details (2-up fields; MOH licence disabled) · Logo and photos (mock uploads, D15) · Contact and address (+ the
// staff-numbers note) · About (AR + EN textareas; the EN frame's Arabic box holds Arabic, §0.4) · the save bar card
// (not sticky, Q34): «آخر تعديل: …» + «تراجع» (Outline) + «احفظ التغييرات» (Primary, tick-circle), both disabled until
// something changes. Org-wide (D11): a branch admin or any other role sees every control disabled; the buttons carry
// the read-only tip.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { useModuleAction } from '@/hooks/use-module-action'
import { notify } from '@/components/nabdi/notify'
import { CR_RE, EMAIL_RE, UNIFIED_RE, VAT_RE, WEBSITE_RE, ABOUT_MAX } from '@/lib/domain/settings'
import { IMAGE_MAX_BYTES, IMAGE_TYPES } from '@/lib/domain/help'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { ActionGroup } from '@/components/nabdi/page-header'
import { FilePickButton } from '@/components/portal/file-pick-button'
import { ReadOnlyTip } from '@/components/portal/settings/shared/settings-card'
import { hijriShort } from '@/components/portal/services/shared/format'
import { SettingsHead } from './section-head'

const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
const PHOTO_ACCEPT = IMAGE_TYPES.join(',')

function formOf(org, locale) {
  return {
    nameAr: org.name?.ar ?? '',
    nameEn: org.name?.en ?? '',
    typeKey: org.typeKey ?? '',
    cr: org.cr ?? '',
    vat: org.vat ?? '',
    unifiedNumber: org.unifiedNumber ?? '',
    email: org.email ?? '',
    website: org.website ?? '',
    address: pick(org.address, locale),
    aboutAr: org.about?.ar ?? '',
    aboutEn: org.about?.en ?? '',
  }
}

/** Logo letter tile (the shell's hospital tile, primary bg, white letter). */
export function LogoTile({ letter, size = 64, className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground',
        size === 72 ? 'size-18 type-h2' : 'size-16 type-h3',
        className,
      )}
    >
      {letter}
    </span>
  )
}

function Stars({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-hidden="true">
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star-1" size={14} className={i < Math.round(value) ? 'text-warning' : 'text-muted-foreground'} />
      ))}
    </span>
  )
}

function TitleCard({ title, children, className }) {
  return (
    <Card className={cn('gap-5', className)}>
      <CardTitle as="h2">{title}</CardTitle>
      {children}
    </Card>
  )
}

/** data: facilityPage(s). */
export function FacilityView({ data }) {
  const t = useTranslations('settings')
  const tf = useTranslations('settings.facility')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const uid = React.useId()
  const { org, counts, rating, lastEdit, types, rights } = data
  const { run, pending } = useModuleAction('settings')
  const upload = useModuleAction('settings')
  const initial = React.useMemo(() => formOf(org, locale), [org, locale])
  const [form, setForm] = React.useState(initial)
  const [errors, setErrors] = React.useState({})
  const [base, setBase] = React.useState(initial)
  // A server refresh (after a save) re-bases the form.
  if (base !== initial) {
    setBase(initial)
    setForm(initial)
    setErrors({})
  }
  const can = rights.facility
  const readOnly = can ? null : t('readOnlyTip')
  const dirty = Object.keys(form).some((k) => form[k] !== initial[k])
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }

  const validate = () => {
    const d = (v) => v.replace(/\s/g, '')
    const e = {}
    if (!form.nameAr.trim()) e.nameAr = te('nameRequired')
    if (!form.nameEn.trim()) e.nameEn = te('nameEnRequired')
    if (!CR_RE.test(d(form.cr))) e.cr = te('crInvalid')
    if (!VAT_RE.test(d(form.vat))) e.vat = te('vatInvalid')
    if (!UNIFIED_RE.test(d(form.unifiedNumber))) e.unifiedNumber = te('unifiedInvalid')
    if (!EMAIL_RE.test(form.email.trim())) e.email = te('emailInvalid')
    if (!WEBSITE_RE.test(form.website.trim())) e.website = te('websiteInvalid')
    if (form.aboutAr.length > ABOUT_MAX) e.aboutAr = te('aboutTooLong', { max: ABOUT_MAX })
    if (form.aboutEn.length > ABOUT_MAX) e.aboutEn = te('aboutTooLong', { max: ABOUT_MAX })
    return e
  }

  const save = async () => {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length) return
    const changed = (...ks) => ks.some((k) => form[k] !== initial[k])
    const body = {}
    if (changed('nameAr', 'nameEn')) body.name = { ar: form.nameAr.trim(), en: form.nameEn.trim() }
    if (changed('typeKey')) body.typeKey = form.typeKey
    for (const k of ['cr', 'vat', 'unifiedNumber', 'email', 'website']) if (changed(k)) body[k] = form[k].trim()
    if (changed('address')) body.address = { ...org.address, [locale]: form.address.trim() }
    if (changed('aboutAr', 'aboutEn')) body.about = { ar: form.aboutAr, en: form.aboutEn }
    await run('facility-save', body, { success: [t('toasts.saved.title'), t('toasts.saved.body')] })
  }

  const pickLogo = (file) => {
    if (!file) return
    if (!IMAGE_TYPES.includes(file.type)) return notify.error(te('fileType'))
    if (file.size > IMAGE_MAX_BYTES) return notify.error(te('fileTooBig'))
    upload.run('logo', { file }, { success: [t('toasts.saved.title'), t('toasts.saved.body')] })
  }
  const photoInput = React.useRef(null)
  const pickPhoto = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!IMAGE_TYPES.includes(f.type)) return notify.error(te('fileType'))
    if (f.size > IMAGE_MAX_BYTES) return notify.error(te('fileTooBig'))
    upload.run('photo', { file: { name: f.name, size: f.size, type: f.type } }, { success: [t('toasts.saved.title'), t('toasts.saved.body')] })
  }

  const field = (key, label, { help, ltr, input, className } = {}) => {
    const id = `${uid}-${key}`
    const errId = `${id}-err`
    const helpId = `${id}-help`
    const described = [errors[key] && errId, help && helpId].filter(Boolean).join(' ') || undefined
    return (
      <Field data-invalid={errors[key] ? true : undefined} className={cn('min-w-0', className)}>
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {input ?? (
          <Input
            id={id}
            value={form[key]}
            onChange={(e) => set({ [key]: e.target.value })}
            disabled={!can}
            dir={ltr ? 'ltr' : undefined}
            className={ltr ? 'text-start tabular-nums' : undefined}
            aria-invalid={errors[key] ? true : undefined}
            aria-describedby={described}
          />
        )}
        {help && (
          <FieldDescription id={helpId} className="type-caption">
            {help}
          </FieldDescription>
        )}
        {errors[key] && (
          <span id={errId} role="alert" className="type-caption text-destructive">
            {errors[key]}
          </span>
        )}
      </Field>
    )
  }

  const name = pick(org.name, locale)
  const typeLabel = (k) => tf(`types.${camel(k)}`)
  const addDisabled = !can || org.photos.length >= 8

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead section="facility" />

      {/* Nabdi profile card */}
      <Card className="flex-row flex-wrap items-center gap-4">
        <LogoTile letter={org.initial?.[locale] ?? name.charAt(0)} />
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
          <h2 className="type-title text-foreground">{name}</h2>
          <p className="type-body-sm text-muted-foreground">
            {tf('profile.sub', { type: pick(org.type, locale), branches: counts.branches, clinics: counts.clinics })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Stars value={rating.avg} />
            <span className="type-caption text-muted-foreground">
              <bdi>{tf('profile.rating', { rating: rating.avg.toFixed(1), count: rating.count })}</bdi>
            </span>
            {org.verified && (
              <Badge variant="success" tone="soft">
                {tf('profile.verified')}
              </Badge>
            )}
          </div>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={org.profileUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="eye" size={16} />
            {tf('profile.view')}
          </a>
        </Button>
      </Card>

      {/* Basic details */}
      <TitleCard title={tf('basic.title')}>
        <div className="grid gap-4 md:grid-cols-2">
          {field('nameAr', tf('basic.nameAr'), {
            input: (
              <Input
                id={`${uid}-nameAr`}
                dir="rtl"
                lang="ar"
                value={form.nameAr}
                maxLength={120}
                disabled={!can}
                onChange={(e) => set({ nameAr: e.target.value })}
                aria-invalid={errors.nameAr ? true : undefined}
                aria-describedby={errors.nameAr ? `${uid}-nameAr-err` : undefined}
                className="text-start"
              />
            ),
          })}
          {field('nameEn', tf('basic.nameEn'), {
            input: (
              <Input
                id={`${uid}-nameEn`}
                dir="ltr"
                lang="en"
                value={form.nameEn}
                maxLength={120}
                disabled={!can}
                onChange={(e) => set({ nameEn: e.target.value })}
                aria-invalid={errors.nameEn ? true : undefined}
                aria-describedby={errors.nameEn ? `${uid}-nameEn-err` : undefined}
                className="text-start"
              />
            ),
          })}
          {field('typeKey', tf('basic.type'), {
            input: (
              <ResponsiveSelect
                id={`${uid}-typeKey`}
                title={tf('basic.type')}
                aria-label={tf('basic.type')}
                value={form.typeKey || undefined}
                onValueChange={(v) => set({ typeKey: v })}
                disabled={!can}
                options={types.map((k) => ({ value: k, label: typeLabel(k) }))}
              />
            ),
          })}
          <Field className="min-w-0">
            <FieldLabel htmlFor={`${uid}-moh`}>{tf('basic.moh')}</FieldLabel>
            <Input id={`${uid}-moh`} value={org.mohLicence ?? ''} disabled readOnly dir="ltr" className="text-start tabular-nums" aria-describedby={`${uid}-moh-help`} />
            <FieldDescription id={`${uid}-moh-help`} className="type-caption">
              {tf('basic.mohHelp')}
            </FieldDescription>
          </Field>
          {field('cr', tf('basic.cr'), { ltr: true })}
          {field('vat', tf('basic.vat'), { ltr: true, help: tf('basic.vatHelp') })}
        </div>
      </TitleCard>

      {/* Logo and photos */}
      <TitleCard title={tf('logo.title')}>
        <div className="flex flex-wrap items-start gap-4">
          <LogoTile letter={org.initial?.[locale] ?? name.charAt(0)} size={72} />
          <div className="flex min-w-0 flex-1 basis-56 flex-col items-start gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="type-label text-foreground">{tf('logo.label')}</span>
              <span className="type-caption text-muted-foreground">{tf('logo.help')}</span>
              {org.logo?.name && (
                <span className="type-caption text-muted-foreground">
                  <bdi>{org.logo.name}</bdi>
                </span>
              )}
            </div>
            <ReadOnlyTip reason={readOnly} label={tf('logo.change')}>
              <FilePickButton
                label={tf('logo.change')}
                icon="export"
                accept={PHOTO_ACCEPT}
                value={null}
                size="sm"
                disabled={!can || upload.pending}
                onChange={pickLogo}
                {...(readOnly ? { tabIndex: -1, 'aria-hidden': true } : {})}
              />
            </ReadOnlyTip>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 md:grid-cols-5">
          <input ref={photoInput} type="file" accept={PHOTO_ACCEPT} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pickPhoto} />
          <ReadOnlyTip reason={readOnly} label={tf('photos.add')} className="w-full">
            <button
              type="button"
              disabled={addDisabled || upload.pending}
              onClick={() => photoInput.current?.click()}
              className="flex h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-border text-primary outline-none transition-colors hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
              {...(readOnly ? { tabIndex: -1, 'aria-hidden': true } : {})}
            >
              <Icon name="add" size={18} />
              <span className="type-caption">{tf('photos.add')}</span>
            </button>
          </ReadOnlyTip>
          {org.photos.map((p, i) => (
            <div key={p.id ?? `${p.name}-${i}`} role="img" aria-label={p.name} className="flex h-20 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Icon name="gallery" size={20} aria-hidden="true" />
            </div>
          ))}
        </div>
      </TitleCard>

      {/* Contact and address */}
      <TitleCard title={tf('contact.title')}>
        <div className="grid gap-4 md:grid-cols-2">
          {field('unifiedNumber', tf('contact.unified'), { ltr: true })}
          {field('email', tf('contact.email'), { ltr: true })}
          {field('website', tf('contact.website'), { ltr: true })}
          {field('address', tf('contact.address'))}
        </div>
        <Alert variant="default">
          <AlertTitle className="whitespace-normal">{tf('contact.note')}</AlertTitle>
        </Alert>
      </TitleCard>

      {/* About */}
      <TitleCard title={tf('about.title')}>
        {[
          ['aboutAr', 'ar', 'rtl'],
          ['aboutEn', 'en', 'ltr'],
        ].map(([key, lang, dir]) => (
          <Field key={key} data-invalid={errors[key] ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-${key}`}>{tf(`about.${lang}`)}</FieldLabel>
            <Textarea
              id={`${uid}-${key}`}
              dir={dir}
              lang={lang}
              value={form[key]}
              maxLength={ABOUT_MAX + 50}
              disabled={!can}
              onChange={(e) => set({ [key]: e.target.value })}
              aria-invalid={errors[key] ? true : undefined}
              aria-describedby={errors[key] ? `${uid}-${key}-err` : undefined}
              className="min-h-24 resize-none text-start"
            />
            {errors[key] && (
              <span id={`${uid}-${key}-err`} role="alert" className="type-caption text-destructive">
                {errors[key]}
              </span>
            )}
          </Field>
        ))}
      </TitleCard>

      {/* Save bar (the last card, not sticky — Q34) */}
      <Card className="flex-row flex-wrap items-center justify-between gap-3 py-4 md:py-4">
        <span className="type-caption text-muted-foreground">
          {lastEdit && tf('save.lastEdited', { name: pick(lastEdit.by?.name, locale), date: hijriShort(lastEdit.at, locale) })}
        </span>
        <ReadOnlyTip reason={readOnly} label={tf('save.save')}>
          <ActionGroup className="max-md:w-full max-md:*:h-11 max-md:*:flex-1">
            <Button variant="outline" disabled={!can || !dirty || pending} onClick={() => (setForm(initial), setErrors({}))} {...(readOnly ? { tabIndex: -1 } : {})}>
              {tf('save.undo')}
            </Button>
            <Button disabled={!can || !dirty || pending} loading={pending} onClick={save} {...(readOnly ? { tabIndex: -1 } : {})}>
              <Icon name="tick-circle" size={16} />
              {tf('save.save')}
            </Button>
          </ActionGroup>
        </ReadOnlyTip>
      </Card>
    </div>
  )
}
