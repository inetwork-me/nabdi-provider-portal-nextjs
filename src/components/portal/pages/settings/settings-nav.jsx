'use client'

// Settings side nav (DS SectionNav: card of Sidebar Items at ≥1024, «القسم» Select below 1024 — Menu · Sections 2030:8652).
import { useTranslations } from 'next-intl'
import { usePathname } from '@/i18n/navigation'
import { SectionNav } from '@/components/portal/section-nav'
import { SETTINGS_SECTIONS, activeSection } from './sections'

export function SettingsNav({ className }) {
  const t = useTranslations('settings')
  const pathname = usePathname()
  const items = SETTINGS_SECTIONS.map((s) => ({ key: s.key, label: t(`sections.${s.key}`), icon: s.icon, href: s.href }))
  return <SectionNav items={items} value={activeSection(pathname)} label={t('sectionLabel')} className={className} />
}
