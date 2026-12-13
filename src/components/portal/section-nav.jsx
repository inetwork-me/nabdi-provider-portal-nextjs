'use client'

// Supply Settings section nav (local pattern, map §1.3): at ≥1024 a card holding Sidebar Items (vertical);
// below 1024 a "Section" Select replaces it (Supply 768 frames). Items: [{ key, label, icon, href? }].
// Controlled by `value` + `onValueChange`; with `href` the items navigate instead (the Select then routes too).
import * as React from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { useRouter } from '@/i18n/navigation'
import { SidebarItem } from '@/components/nabdi/sidebar-item'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const T = { section: { ar: 'القسم', en: 'Section' } }

export function SectionNav({ items = [], value, onValueChange, label, className }) {
  const locale = useLocale()
  const router = useRouter()
  const id = React.useId()
  const choose = (key) => {
    const it = items.find((i) => i.key === key)
    if (it?.href) router.push(it.href)
    onValueChange?.(key)
  }
  return (
    <div data-slot="section-nav" className={className}>
      <nav
        aria-label={label ?? T.section[locale]}
        className="flex flex-col gap-0.5 rounded-xl border border-border bg-card p-2 shadow-sm max-lg:hidden"
      >
        {items.map((i) => (
          <SidebarItem
            key={i.key}
            icon={i.icon}
            label={i.label}
            href={i.href}
            active={i.key === value}
            onClick={i.href ? undefined : () => choose(i.key)}
          />
        ))}
      </nav>
      <div className={cn('flex flex-col gap-2 lg:hidden')}>
        <label htmlFor={id} className="type-label-sm text-foreground">
          {label ?? T.section[locale]}
        </label>
        <Select value={value} onValueChange={choose}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((i) => (
              <SelectItem key={i.key} value={i.key}>
                {i.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
