'use client'

// Settings Section head (C 2002:4, every section of builder A): title (Heading 4) + description (Body sm muted) at the
// start, section actions at the end (Outline secondary + Primary, primary rightmost in both languages; full buttons at
// every width as drawn at 768). Role gating: the route spec (sections.js) gives `common.errors.forbidden` for a role
// without the flow; `readOnly` adds the org-only tip «هذي لمدير النظام بس» (Q28, D11) for a branch admin.
// Also the section skeletons (map §5: form sections = 3 Form cards, tables = 1 card of 6 rows).
import { useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageActions } from '@/components/portal/page-top'
import { useResolveAction } from '@/components/portal/pages/route-top'
import { SETTINGS_SECTIONS, PERMISSIONS_HEAD } from '@/components/portal/pages/settings/sections'

/**
 * section: 'facility' | 'branches' | 'clinics' | 'users' | 'permissions'. description overrides the static head copy.
 * actions: { secondary?: { onClick?, href?, readOnly?, disabled?, loading? }, primary?: {…} } merged over the spec.
 */
export function SettingsHead({ section, description, actions }) {
  const t = useTranslations('settings')
  const resolve = useResolveAction('settings')
  const spec = section === 'permissions' ? PERMISSIONS_HEAD : SETTINGS_SECTIONS.find((s) => s.key === section)
  const one = (slot) => {
    const base = resolve(spec?.actions?.[slot])
    const extra = actions?.[slot]
    if (!base || !extra) return undefined
    const { readOnly, ...rest } = extra
    const merged = { ...base, ...rest, icon: rest.icon ?? base.icon }
    if (base.disabledReason) return { ...merged, onClick: undefined, href: undefined, disabledReason: base.disabledReason }
    if (readOnly) return { ...merged, onClick: undefined, href: undefined, disabledReason: t('readOnlyTip') }
    if (rest.href) merged.onClick = undefined
    return merged
  }
  const acts = actions && { secondary: one('secondary'), primary: one('primary') }
  const desc = description ?? (t.has(`heads.${section}.description`) ? t(`heads.${section}.description`) : null)
  return (
    <div data-slot="section-head" className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <h1 className="type-h4 text-foreground">{t(`heads.${section}.title`)}</h1>
        {desc && <p className="type-body-sm text-muted-foreground">{desc}</p>}
      </div>
      {acts && <PageActions actions={acts} collapse={false} />}
    </div>
  )
}

function FormCard() {
  return (
    <Card className="gap-5">
      <Skeleton className="h-4 w-40" />
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="flex min-w-0 flex-col gap-2">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
        ))}
      </div>
    </Card>
  )
}

function HeadSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-3 w-72 max-w-full" />
    </div>
  )
}

/** kind 'form' (Facility: 3 Form cards, built from the real layout, not the overflowing drawing) | 'table' (6 rows). */
export function SettingsSkeleton({ kind = 'form', stats = false }) {
  const t = useTranslations('common.states')
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">{t('loading')}</span>
      <HeadSkeleton />
      {kind === 'form' ? (
        <>
          <FormCard />
          <FormCard />
          <FormCard />
        </>
      ) : (
        <>
          {stats && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Card key={i} className="gap-3">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-7 w-16" />
                  <Skeleton className="h-3 w-28" />
                </Card>
              ))}
            </div>
          )}
          <Card className="gap-0 p-0 md:p-0">
            <div className="flex items-center gap-6 border-b border-border bg-muted/50 px-4 py-3 md:px-6">
              {Array.from({ length: 4 }, (_, c) => (
                <Skeleton key={c} className="h-3 flex-1" />
              ))}
            </div>
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex items-center gap-6 border-b border-border px-4 py-5 last:border-b-0 md:px-6">
                {Array.from({ length: 4 }, (_, c) => (
                  <Skeleton key={c} className={c === 0 ? 'h-3 flex-[2]' : 'h-3 flex-1'} />
                ))}
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  )
}
