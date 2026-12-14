'use client'

// Calendar legend (C2): under the grid card, gap 12; swatch 12 rounded-sm (tone fill + 1 px tone border, dashed for
// awaiting reply) + Caption. «مؤكد · حضر · بالانتظار · بانتظار ردك · لم يحضر».
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { BOOKING_STATUS } from './shared'

const DEFAULT = ['confirmed', 'checked-in', 'waiting', 'awaiting', 'no-show']

export function CalendarLegend({ statuses = DEFAULT, className }) {
  const locale = useLocale()
  return (
    <ul data-slot="calendar-legend" className={cn('flex flex-wrap items-center gap-x-3 gap-y-1', className)}>
      {statuses.map((s) => (
        <li key={s} className="flex items-center gap-1.5 type-caption text-muted-foreground">
          <span aria-hidden="true" className={cn('size-3 rounded-[3px] border', BOOKING_STATUS[s].swatch)} />
          {BOOKING_STATUS[s].label[locale]}
        </li>
      ))}
    </ul>
  )
}
