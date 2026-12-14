// Visit / activity timeline (composition C4 «مراحل الزيارة» 2027:2910, and the Booking activity log 27:9003).
// Vertical list, dot at the logical start. Step state: done (success dot) · current (primary dot, foreground text) ·
// upcoming (bg-border dot, muted text). Title Body sm medium + sub Caption muted.
// connector (Booking activity): 8 px dots joined by a 1 px border line; tone per step 'muted' | 'primary'.
import * as React from 'react'
import { cn } from '@/lib/utils'

const DOT = {
  done: 'bg-success',
  current: 'bg-primary',
  upcoming: 'bg-border',
  primary: 'bg-primary',
  muted: 'bg-muted-foreground',
  warning: 'bg-warning', // pending step (Case «بانتظار موافقته والدفع», amber dot 37:19930)
  destructive: 'bg-destructive', // terminal step of a cancelled / not-home visit (Wave 4, builder copy)
}

/**
 * steps: [{ key, title, sub, state: 'done'|'current'|'upcoming'|'primary'|'muted'|'warning'|'destructive' }].
 * connector: draw the 1 px line between dots (activity log style, 8 px dots, gap 20); default visit style (10 px dots, gap 16).
 * label: aria-label of the list.
 */
export function VisitTimeline({ steps = [], connector = false, label, className }) {
  return (
    <ol data-slot="visit-timeline" aria-label={label} className={cn('flex flex-col', connector ? 'gap-0' : 'gap-4', className)}>
      {steps.map((s, i) => {
        const state = s.state ?? 'upcoming'
        const current = state === 'current'
        const last = i === steps.length - 1
        return (
          <li key={s.key ?? i} aria-current={current ? 'step' : undefined} className="flex gap-3">
            <span className="relative flex w-2.5 shrink-0 justify-center pt-[7px]" aria-hidden="true">
              <span className={cn('relative z-10 rounded-full', connector ? 'size-2' : 'size-2.5', DOT[state])} />
              {connector && !last && <span className="absolute top-[19px] -bottom-[7px] w-px bg-border" />}
            </span>
            <div className={cn('flex min-w-0 flex-col', connector && !last && 'pb-5')}>
              <span className={cn('type-label-sm', state === 'upcoming' ? 'text-muted-foreground' : 'text-foreground')}>{s.title}</span>
              {s.sub && <span className="type-caption text-muted-foreground">{s.sub}</span>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
