// Nabdi Help Bar (DS 100:2256): glass bar that opens help (Supply: Help article → ticket sheet).
// Box w-[358px] (fills on small screens) h-16 rounded-2xl p-3 ps-4 gap-3; fill white/85 + GLASS (backdrop-blur 8)
// + border white/80 + shadow radius 24 at 14% (the glass whites are the map's raw values, §4.5).
// Contents: Nouf orb 40 (radial brand gradient, 2 px card ring, inner highlight) · title Label + subtitle Caption
// muted · arrow-right-2 20 muted (flips in RTL). Renders a next-intl Link with `href`, else a button.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Link } from '@/i18n/navigation'

export function NoufOrb({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-block size-10 shrink-0 rounded-full bg-radial-[at_30%_30%] from-gradient-from to-gradient-to ring-2 ring-card shadow-[inset_0_2px_6px_rgb(255_255_255/0.45)]',
        className,
      )}
    />
  )
}

export function HelpBar({ title, subtitle, href, onClick, className, ...props }) {
  const cls = cn(
    'group/help-bar flex h-16 w-full max-w-[358px] items-center gap-3 rounded-2xl border border-white/80 bg-white/85 p-3 ps-4 text-start backdrop-blur-[8px] outline-none transition-shadow shadow-[0_8px_24px_color-mix(in_oklab,var(--foreground)_14%,transparent)] hover:shadow-[0_10px_28px_color-mix(in_oklab,var(--foreground)_18%,transparent)] focus-visible:ring-[3px] focus-visible:ring-ring/50',
    className,
  )
  const inner = (
    <>
      <NoufOrb />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate type-label text-foreground">{title}</span>
        {subtitle && <span className="truncate type-caption text-muted-foreground">{subtitle}</span>}
      </span>
      <Icon name="arrow-right-2" size={20} className="text-muted-foreground transition-transform group-hover/help-bar:translate-x-0.5 rtl:group-hover/help-bar:-translate-x-0.5" />
    </>
  )
  if (href) {
    return (
      <Link href={href} data-slot="help-bar" className={cls} {...props}>
        {inner}
      </Link>
    )
  }
  return (
    <button type="button" data-slot="help-bar" onClick={onClick} className={cls} {...props}>
      {inner}
    </button>
  )
}
