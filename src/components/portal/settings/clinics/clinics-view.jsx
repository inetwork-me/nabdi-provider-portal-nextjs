'use client'

// Clinics & specialties (AR 2020:1902 / 768 2020:2483 · EN 2031:11630 / 2031:12427; map Pass A "Clinics", §7.8, Q11,
// Q12, Q14). Section head + «27 عيادة في 3 فروع · …» + Primary sm «أضف عيادة» · filters: Branch Select «فرع العزيزية ·
// 12 عيادة» + Status Select (URL ?branch=&status=) · table: Clinic (name + doctor line, D7) · Nabdi specialty 190 (null =
// «مو موجود في نبضي») · Doctors 72 · Services 72 (live services, Q14) · «تطلع في نبضي» Switch sm 110 (on needs a Nabdi
// specialty + a live service: else disabled with the reason; off always) · ⋯ (Menu Clinic 2029:9317: «عدّل العيادة» ·
// «خدمات العيادة» → /services?clinic= · «أخفها من نبضي» eye-slash / «اعرضها في نبضي» eye). Rows are not clickable (as
// drawn). Foot «8 من 12 عيادة» + Outline sm «اعرض الكل» / «اعرض أقل» (?all=1). 768: specialty + doctors drop.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { DataTable } from '@/components/nabdi/data-table'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { SettingsHead } from '../facility/section-head'
import { ClinicSheet } from './clinic-sheet'

function DoctorLine({ row }) {
  const t = useTranslations('settings.clinics')
  const locale = useLocale()
  let text
  if (row.therapists != null) text = t('therapistsLine', { count: row.therapists })
  else if (!row.doctors?.count) text = row.specialtyCode === 'MED-RAD' ? t('referralOnly') : t('noDoctors')
  else text = t('doctorsLine', { first: pick(row.doctors.first, locale), others: row.doctors.others, sex: row.doctors.secondSex ?? 'm' })
  return <span className="truncate type-caption text-muted-foreground">{text}</span>
}

/** «تطلع في نبضي»: off always allowed; on only when nabdi.allowed (else disabled + the reason as a tooltip). */
function VisibilitySwitch({ row, onToggle, pending, tour }) {
  const t = useTranslations('settings')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const reason = !row.canEdit ? t('readOnlyTip') : !row.onNabdi && !row.nabdi.allowed ? te(row.nabdi.reason) : null
  const label = `${t('clinics.col.onNabdi')} · ${pick(row.name, locale)}`
  const sw = (
    <Switch
      size="sm"
      checked={row.onNabdi}
      disabled={Boolean(reason) || pending}
      onCheckedChange={(v) => onToggle(row, v)}
      aria-label={reason ? undefined : label}
      {...(reason ? { tabIndex: -1, 'aria-hidden': true } : {})}
    />
  )
  return (
    <span data-tour={tour} className="relative z-10 inline-flex min-h-11 items-center md:min-h-0">
      {reason ? (
        <SimpleTooltip label={reason}>
          <span tabIndex={0} role="switch" aria-checked={row.onNabdi} aria-disabled="true" aria-label={`${label}. ${reason}`} className="inline-flex rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {sw}
          </span>
        </SimpleTooltip>
      ) : (
        sw
      )}
    </span>
  )
}

function RowMenu({ row, onEdit, onToggle, tour }) {
  const t = useTranslations('settings')
  const tm = useTranslations('settings.menus.clinic')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const router = useRouter()
  const name = pick(row.name, locale)
  const showReason = !row.canEdit ? t('readOnlyTip') : !row.onNabdi && !row.nabdi.allowed ? te(row.nabdi.reason) : null
  const withReason = (label, reason) =>
    reason ? (
      <span className="flex flex-col">
        <span>{label}</span>
        <span className="type-caption text-muted-foreground">{reason}</span>
      </span>
    ) : (
      label
    )
  return (
    <ResponsiveMenu
      title={t('clinics.rowMenu', { clinic: name })}
      trigger={
        <Button variant="outline" size="icon-sm" aria-label={t('clinics.rowMenu', { clinic: name })} data-tour={tour} className="relative z-10">
          <Icon name="more" size={16} />
        </Button>
      }
      items={[
        { key: 'edit', label: tm('edit'), icon: 'edit-2', tour: tour && 'clinic-menu-edit', onSelect: onEdit },
        { key: 'services', label: tm('services'), icon: 'tag', tour: tour && 'clinic-menu-services', onSelect: () => router.push(`/services?clinic=${row.id}`) },
        row.onNabdi
          ? { key: 'hide', label: withReason(tm('hide'), row.canEdit ? null : t('readOnlyTip')), icon: 'eye-slash', disabled: !row.canEdit, onSelect: () => onToggle(row, false) }
          : { key: 'show', label: withReason(tm('show'), showReason), icon: 'eye', disabled: Boolean(showReason), onSelect: () => onToggle(row, true) },
      ]}
    />
  )
}

/** data: clinicsPage(s, { branch, status, all }) + all (bool). */
export function ClinicsView({ data }) {
  const t = useTranslations('settings.clinics')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const [navPending, startTransition] = React.useTransition()
  const { run, pending } = useModuleAction('settings')
  const [overlay, setOverlay] = React.useState(null)
  const { rows, branches, rights } = data
  const branch = branches.find((b) => b.id === data.branch)
  const totalClinics = branches.reduce((n, b) => n + b.count, 0)
  const canAdd = rights.clinics && (rights.orgAdmin || rights.branchIds.includes(data.branch))

  const go = (patch) => {
    const sp = new URLSearchParams(search.toString())
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '' || v === 'all' || v === false) sp.delete(k)
      else sp.set(k, v === true ? '1' : v)
    }
    const qs = sp.toString()
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }))
  }
  const toggle = (row, on) => run('clinic-visibility', { id: row.id, on })
  const row = overlay?.id ? rows.find((r) => r.id === overlay.id) : null

  const columns = [
    {
      key: 'clinic',
      header: t('col.clinic'),
      mobile: 'title',
      cell: (r) => (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate type-label text-foreground">{pick(r.name, locale)}</span>
          <DoctorLine row={r} />
        </div>
      ),
    },
    {
      key: 'specialty',
      header: t('col.specialty'),
      width: 190,
      hideBelow: 'lg',
      cell: (r) => <span className="type-body-sm text-muted-foreground">{r.specialty ? pick(r.specialty, locale) : t('notOnNabdi')}</span>,
    },
    { key: 'doctors', header: t('col.doctors'), width: 72, hideBelow: 'lg', cell: (r) => <span className="type-body-sm tabular-nums text-foreground">{r.therapists ?? r.doctors?.count ?? 0}</span> },
    { key: 'services', header: t('col.services'), width: 72, mobile: 'meta', cell: (r) => <span className="type-body-sm tabular-nums text-foreground">{r.services}</span> },
    { key: 'onNabdi', header: t('col.onNabdi'), width: 110, mobile: 'status', cell: (r) => <VisibilitySwitch row={r} onToggle={toggle} pending={pending} tour={r.id === rows[0]?.id ? 'clinic-visible' : undefined} /> },
  ]

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SettingsHead
        section="clinics"
        description={t('desc', { clinics: totalClinics, branches: branches.length })}
        actions={{ primary: { icon: 'add', onClick: () => setOverlay({ kind: 'add' }), readOnly: !canAdd } }}
      />
      <div className={cn('flex min-w-0 flex-col gap-4 transition-opacity', navPending && 'opacity-60')} aria-busy={navPending || undefined}>
        <div className="grid grid-cols-2 gap-3" data-tour="clinics-filters">
          <ResponsiveSelect
            title={t('filter.branchLabel')}
            aria-label={t('filter.branchLabel')}
            value={data.branch}
            onValueChange={(v) => go({ branch: v, all: false })}
            options={branches.map((b) => ({ value: b.id, label: t('filter.branchOption', { branch: pick(b.name, locale), count: b.count }) }))}
          />
          <ResponsiveSelect
            title={t('filter.statusLabel')}
            aria-label={t('filter.statusLabel')}
            value={data.status}
            onValueChange={(v) => go({ status: v, all: false })}
            options={[
              { value: 'all', label: t('filter.statusAll') },
              { value: 'visible', label: t('filter.statusOnNabdi') },
              { value: 'hidden', label: t('filter.statusHidden') },
            ]}
          />
        </div>
        <DataTable
          columns={columns}
          rows={rows}
          rowActions={(r) => <RowMenu row={r} tour={r.id === rows[0]?.id ? 'clinic-menu' : undefined} onEdit={() => setOverlay({ kind: 'edit', id: r.id })} onToggle={toggle} />}
          cellClassName="h-[67px]"
          caption={t('caption')}
          empty={<p className="px-6 py-10 text-center type-body-sm text-muted-foreground">{t('empty')}</p>}
        />
        {data.total > data.first && (
          <div className="flex items-center justify-between gap-3">
            <span className="type-caption text-muted-foreground">{t('foot.count', { count: data.shown, total: data.total })}</span>
            <Button variant="outline" size="sm" data-tour="clinics-all" onClick={() => go({ all: !data.all })}>
              {data.all ? t('foot.showLess') : t('foot.showAll')}
            </Button>
          </div>
        )}
      </div>
      <Alert variant="info">
        <AlertTitle className="whitespace-normal">{t('note', { count: data.specialtyCount })}</AlertTitle>
      </Alert>

      <ClinicSheet
        open={overlay?.kind === 'add' || overlay?.kind === 'edit'}
        onOpenChange={(o) => !o && setOverlay(null)}
        row={overlay?.kind === 'edit' ? row : null}
        readOnly={overlay?.kind === 'edit' ? !row?.canEdit : !canAdd}
        branch={branch}
        doctors={data.doctors}
        specialtyCount={data.specialtyCount}
      />
    </div>
  )
}
