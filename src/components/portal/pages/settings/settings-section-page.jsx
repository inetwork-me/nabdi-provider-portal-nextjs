'use client'

// One Settings section in Wave 1: crumbs (via routes.js), the Section head (title + description + section actions,
// word for word from Figma) and a DS placeholder body. The facility sticky save bar and every section's content arrive
// in Wave 6.
import { useTranslations } from 'next-intl'
import { PageActions } from '@/components/portal/page-top'
import { ModulePage } from '../module-page'
import { useResolveAction } from '../route-top'
import { SETTINGS_SECTIONS, PERMISSIONS_HEAD } from './sections'

function SectionHead({ section }) {
  const t = useTranslations('settings')
  const resolve = useResolveAction('settings')
  const a = section.actions
  const actions = a && { secondary: resolve(a.secondary), primary: resolve(a.primary) }
  const hasDescription = t.has(`heads.${section.key}.description`)
  return (
    <div data-slot="section-head" className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <h1 className="type-h4 text-foreground">{t(`heads.${section.key}.title`)}</h1>
        {hasDescription && <p className="type-body-sm text-muted-foreground">{t(`heads.${section.key}.description`)}</p>}
      </div>
      {actions && <PageActions actions={actions} collapse={false} />}
    </div>
  )
}

export function SettingsSectionPage({ section: key }) {
  const t = useTranslations('settings')
  const section = key === 'permissions' ? PERMISSIONS_HEAD : SETTINGS_SECTIONS.find((s) => s.key === key)
  return <ModulePage before={<SectionHead section={section} />} placeholderTitle={t(`heads.${section.key}.title`)} />
}
