'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RatingLine } from '@/components/nabdi/doctor-card'
import { primaryRightmost } from '@/lib/reading-order'

const T = {
  ar: { open: 'مفتوح الحين', directions: 'الاتجاهات', book: 'احجز', more: (n) => `+${n}`, moreLabel: (n) => `و${n} تخصصات ثانية` },
  en: { open: 'Open now', directions: 'Directions', book: 'Book', more: (n) => `+${n}`, moreLabel: (n) => `and ${n} more specialties` },
}

/**
 * Clinic Card (Figma 38:403 · LTR 38:264 / RTL 38:334, 296×396).
 * Photo area h-120 bg-primary-soft (photo or a centred `hospital` 48 primary placeholder) + open badge (Success Soft) at top-start.
 * Body p-4 gap-2: name (Title) · area + distance (location) · amber rating · specialty Badges Secondary Soft (max 3 + "+N").
 * Footer: Directions (Outline, opens maps) + Book (primary, rightmost in both languages).
 * States: hover shadow-md + border-primary/40; focus-visible ring 2 px offset 2 (from the name link, stretched over the card).
 * Opening hours come from the branch schedule → pass open={true|false}.
 */
export function ClinicCard({
  name,
  photo,
  open = true,
  location,
  rating,
  reviews,
  specialties = [],
  maxSpecialties = 3,
  href = '#',
  onDirections,
  onBook,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const shown = specialties.slice(0, maxSpecialties)
  const rest = specialties.length - shown.length
  const actions = primaryRightmost(
    [
      <Button key="d" variant="outline" className="relative z-10 flex-1" onClick={onDirections}>
        {t.directions}
      </Button>,
      <Button key="b" className="relative z-10 flex-1" onClick={onBook}>
        {t.book}
      </Button>,
    ],
    locale,
  )
  return (
    <div
      data-slot="clinic-card"
      className={cn(
        'relative flex h-full min-h-[396px] w-full max-w-[296px] flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-[box-shadow,border-color]',
        'hover:border-primary/40 hover:shadow-md',
        'has-[[data-card-link]:focus-visible]:ring-2 has-[[data-card-link]:focus-visible]:ring-ring has-[[data-card-link]:focus-visible]:ring-offset-2 has-[[data-card-link]:focus-visible]:ring-offset-background',
        className,
      )}
      {...props}
    >
      <div className="relative flex h-[120px] shrink-0 items-center justify-center bg-primary-soft text-primary">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="size-full object-cover" />
        ) : (
          <Icon name="hospital" size={48} />
        )}
        {open && (
          <Badge variant="success" tone="soft" className="absolute start-3 top-3">
            {t.open}
          </Badge>
        )}
      </div>
      <div className="flex flex-col gap-2 p-4">
        <a href={href} data-card-link className="type-title text-foreground outline-none after:absolute after:inset-0 after:rounded-xl">
          {name}
        </a>
        {location && (
          <div className="flex items-center gap-1.5 type-body-sm text-muted-foreground">
            <Icon name="location" size={16} />
            <span>{location}</span>
          </div>
        )}
        {rating != null && <RatingLine rating={rating} reviews={reviews} />}
        {specialties.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {shown.map((s) => (
              <Badge key={s} variant="secondary" tone="soft">
                {s}
              </Badge>
            ))}
            {rest > 0 && (
              <Badge variant="secondary" tone="soft" aria-label={t.moreLabel(rest)}>
                <bdi>{t.more(rest)}</bdi>
              </Badge>
            )}
          </div>
        )}
      </div>
      <div className="flex-1" />
      <div className="flex gap-2 px-4 pb-4">{actions}</div>
    </div>
  )
}
