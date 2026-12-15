'use client'

// Settings side nav (DS SectionNav: card of Sidebar Items at ≥1024, «القسم» Select below 1024 — Menu · Sections 2030:8652).
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { SectionNav } from '@/components/portal/section-nav'
import { access } from '@/lib/domain/roles'
import { visibleSections, activeSection } from './sections'

/** role: the session role (undefined while the session loads → every section). */
export function SettingsNav({ role, className }) {
  const t = useTranslations('settings')
  const pathname = usePathname()
  const items = visibleSections(role, access).map((s) => ({ key: s.key, label: t(`sections.${s.key}`), icon: s.icon, href: s.href }))
  // Wave 7 tour anchor (tour 28): SectionNav takes no extra props, so the wrapper carries it (and the layout className).
  return (
    <div data-tour="settings-nav" className={className}>
      <SectionNav items={items} value={activeSection(pathname)} label={t('sectionLabel')} />
    </div>
  )
}
