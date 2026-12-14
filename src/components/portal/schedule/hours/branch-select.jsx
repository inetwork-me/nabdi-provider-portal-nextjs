'use client'

// Branch Select of the Schedule tabs (DS Select, Filled; w220 on Working days / Booking rules, w180 on Staff).
// Changing it reloads the tab for that branch (`?branch=`), keeping the other query params (e.g. `week`).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useSearchParams } from 'next/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { branchShort } from './format'

export function BranchSelect({ branches = [], value, className }) {
  const locale = useLocale()
  const t = useTranslations('schedule')
  const router = useRouter()
  const pathname = usePathname()
  const search = useSearchParams()
  const change = (id) => {
    const q = new URLSearchParams(search.toString())
    q.set('branch', id)
    router.push(`${pathname}?${q.toString()}`)
  }
  return (
    <ResponsiveSelect
      value={value}
      onValueChange={change}
      options={branches.map((b) => ({ value: b.id, label: branchShort(b, locale) }))}
      aria-label={t('branchLabel')}
      title={t('branchLabel')}
      className={cn('w-[220px] max-w-full', className)}
    />
  )
}
