'use client'

// Facility info (AR 2019:55 / 768 2019:925 · EN 2031:8469 / 2031:9596; map Pass A "Facility info", §7.9, Q32–Q34, Q37,
// Q47). Section head (no actions) · Nabdi profile card (logo tile 64 · name · «مستشفى عام · 3 فروع · 27 عيادة» · 5
// stars + «4.6 · 1,284 تقييم» + Badge «موثّق من نبضي» · Outline sm «شوف ملفك في نبضي» → the public profile, new tab) ·
// Basic details (2-up fields; MOH licence disabled) · Logo and photos (mock uploads, D15; v1.1 #2: DS Logo Tile with
// change / remove (AlertDialog confirm → settings/logo { file: null }) + Photo Strip whose ⋯ menu removes a photo or makes
// it the main one → settings/photo { remove | main }) · Contact and address (+ the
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
import { IMAGE_MAX_BYTES } from '@/lib/domain/help'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { ActionGroup } from '@/components/nabdi/page-header'
import { LogoTile, LOGO_MAX_BYTES } from '@/components/nabdi/logo-tile'
import { PhotoStrip, PHOTO_TYPES } from '@/components/nabdi/photo-tile'
import { RatingStars } from '@/components/nabdi/rating-stars'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ReadOnlyTip } from '@/components/portal/settings/shared/settings-card'
import { hijriShort } from '@/components/portal/services/shared/format'
import { SettingsHead } from './section-head'

const camel = (k) => k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())
// DS hint «PNG أو SVG · حتى 2 ميجا»; the logo route takes the same (settings-actions LOGO_TYPES).
const LOGO_PICK_TYPES = ['image/png', 'image/svg+xml']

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

/** Profile preview letter tile (the shell's hospital tile, primary bg, white letter). */
function ProfileTile({ letter, size = 64, className }) {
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

function TitleCard({ title, children, className, tour }) {
  return (
    <Card data-tour={tour} className={cn('gap-5', className)}>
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

  const saved = [t('toasts.saved.title'), t('toasts.saved.body')]
  const reject = (reason) => notify.error(te(reason === 'type' ? 'fileType' : 'fileTooBig'))
  const [confirmLogo, setConfirmLogo] = React.useState(false)
  const removeLogo = async () => {
    const res = await upload.run('logo', { file: null }, { success: saved })
    if (res) setConfirmLogo(false)
  }
  const photoMenu = (p, i) => [
    { key: 'main', label: tf('photos.main'), icon: 'star-1', disabled: i === 0 || upload.pending, onSelect: () => upload.run('photo', { main: i }, { success: saved }) },
    { key: 'remove', label: tf('photos.remove'), icon: 'trash', variant: 'destructive', disabled: upload.pending, onSelect: () => upload.run('photo', { remove: i }, { success: saved }) },
  ]

  const field = (key, label, { help, ltr, input, className, tour } = {}) => {
    const id = `${uid}-${key}`
    const errId = `${id}-err`
    const helpId = `${id}-help`
    const described = [errors[key] && errId, help && helpId].filter(Boolean).join(' ') || undefined
    return (
      <Field data-tour={tour} data-invalid={errors[key] ? true : undefined} className={cn('min-w-0', className)}>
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

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead section="facility" />

      {/* Nabdi profile card */}
      <Card data-tour="facility-preview" className="flex-row flex-wrap items-center gap-4">
        <ProfileTile letter={org.initial?.[locale] ?? name.charAt(0)} />
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
          <h2 className="type-title text-foreground">{name}</h2>
          <p className="type-body-sm text-muted-foreground">
            {tf('profile.sub', { type: pick(org.type, locale), branches: counts.branches, clinics: counts.clinics })}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <RatingStars value={rating.avg} size={12} />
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
        <Button variant="outline" size="sm" asChild data-tour="facility-profile">
          <a href={org.profileUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="eye" size={16} />
            {tf('profile.view')}
          </a>
        </Button>
      </Card>

      {/* Basic details */}
      <TitleCard title={tf('basic.title')} tour="facility-basic">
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
            tour: 'facility-type',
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
        <ReadOnlyTip reason={readOnly} label={tf('logo.label')} className="self-start">
          {/* No uploaded logo → the hospital letter (as the shell shows it) with «غيّر الشعار»; an uploaded one can be removed. */}
          <LogoTile
            fallback={org.initial?.[locale] ?? name.charAt(0)}
            title={tf('logo.label')}
            hint={tf('logo.help')}
            types={LOGO_PICK_TYPES}
            maxBytes={LOGO_MAX_BYTES}
            disabled={!can}
            pending={upload.pending}
            onPick={(file) => upload.run('logo', { file }, { success: saved })}
            onReject={reject}
            onRemove={org.logo ? () => setConfirmLogo(true) : undefined}
          />
        </ReadOnlyTip>
        <ReadOnlyTip reason={readOnly} label={tf('photos.add')} className="self-start">
          <PhotoStrip
            photos={org.photos.map((p, i) => ({ key: p.id ?? `${p.name}-${i}`, src: p.src, alt: p.name }))}
            menuFor={can ? photoMenu : undefined}
            menuLabel={tf('photos.menu')}
            className="max-md:grid-cols-[repeat(auto-fill,72px)]"
            types={PHOTO_TYPES}
            maxBytes={IMAGE_MAX_BYTES}
            disabled={!can || upload.pending}
            onPick={(file) => upload.run('photo', { file }, { success: saved })}
            onReject={reject}
          />
        </ReadOnlyTip>
        <AlertDialog open={confirmLogo} onOpenChange={(o) => !upload.pending && setConfirmLogo(o)}>
          <AlertDialogContent size="md">
            <AlertDialogHeader>
              <AlertDialogTitle>{tf('logo.removeConfirm.title')}</AlertDialogTitle>
              <AlertDialogDescription>{tf('logo.removeConfirm.body')}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={upload.pending}>{tf('logo.removeConfirm.cancel')}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={upload.pending}
                onClick={(e) => {
                  e.preventDefault()
                  removeLogo()
                }}
              >
                {tf('logo.removeConfirm.confirm')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </TitleCard>

      {/* Contact and address */}
      <TitleCard title={tf('contact.title')} tour="facility-contact">
        <div className="grid gap-4 md:grid-cols-2">
          {field('unifiedNumber', tf('contact.unified'), { ltr: true })}
          {field('email', tf('contact.email'), { ltr: true })}
          {field('website', tf('contact.website'), { ltr: true, tour: 'facility-website' })}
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
          <Field key={key} data-tour={lang === locale ? 'facility-about' : undefined} data-invalid={errors[key] ? true : undefined}>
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
            <Button variant="outline" data-tour="facility-undo" disabled={!can || !dirty || pending} onClick={() => (setForm(initial), setErrors({}))} {...(readOnly ? { tabIndex: -1 } : {})}>
              {tf('save.undo')}
            </Button>
            <Button data-tour="facility-save" disabled={!can || !dirty || pending} loading={pending} onClick={save} {...(readOnly ? { tabIndex: -1 } : {})}>
              <Icon name="tick-circle" size={16} />
              {tf('save.save')}
            </Button>
          </ActionGroup>
        </ReadOnlyTip>
      </Card>
    </div>
  )
}
