'use client'

// Dashboard Home (A 56:5028 / EN 61:6721; map §2.2–§2.5). PLUMBING STUB — builder A builds it from `data`
// (dashboardFor(s), shape in src/lib/server/dashboard.js). Layout: data.layout 'full' | 'home-care' (coordinator, Q6) |
// 'minimal'. A section missing from `data` is hidden for the role; `{ error: true }` = that card's inline error.
import { useTranslations } from 'next-intl'
import { PagePlaceholder } from '@/components/portal/pages/states'

export function DashboardHome({ data }) {
  const t = useTranslations('common')
  void data
  return <PagePlaceholder icon="category" title={t('home')} />
}
