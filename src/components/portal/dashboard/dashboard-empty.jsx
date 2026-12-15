'use client'

// Dashboard Empty / setup (A 59:6342 / EN 61:9842; map §2.6, Q16, Q28, Q29). PLUMBING STUB — builder A builds it from
// `data.setup` (steps, done, total, next) and `data.manager` (Support dialog preset, useSupport().open({ managerName })).
import { useTranslations } from 'next-intl'
import { PagePlaceholder } from '@/components/portal/pages/states'

export function DashboardEmpty({ data }) {
  const t = useTranslations('common')
  void data
  return <PagePlaceholder icon="category" title={t('home')} />
}
