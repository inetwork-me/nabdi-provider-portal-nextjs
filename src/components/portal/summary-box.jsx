// Supply Summary box (local pattern, map §1.3 / gap §6.16): inside sheets and dialogs.
// rounded-lg py-3 px-4 gap-2; bg-muted, or bg-destructive-soft for losses (tone="destructive").
// Lines: label Body sm muted at the start, value Label at the end; tint "profit" → text-success, "loss" → text-destructive.
// Pass money as already-formatted text (lib/money formatMoney); values are wrapped in <bdi> so numbers stay LTR.
import * as React from 'react'
import { cn } from '@/lib/utils'

const TINT = { profit: 'text-success', loss: 'text-destructive' }

export function SummaryBox({ lines = [], tone = 'muted', className, children }) {
  return (
    <dl
      data-slot="summary-box"
      data-tone={tone}
      className={cn('flex flex-col gap-2 rounded-lg px-4 py-3', tone === 'destructive' ? 'bg-destructive-soft' : 'bg-muted', className)}
    >
      {lines.map((l, i) => (
        <div key={l.key ?? i} className="flex items-baseline justify-between gap-4">
          <dt className="type-body-sm text-muted-foreground">{l.label}</dt>
          <dd className={cn('type-label tabular-nums text-foreground', TINT[l.tint])}>
            <bdi>{l.value}</bdi>
          </dd>
        </div>
      ))}
      {children}
    </dl>
  )
}
