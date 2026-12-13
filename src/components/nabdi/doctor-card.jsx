'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { PriceTag } from '@/components/nabdi/price-tag'
import { primaryRightmost } from '@/lib/reading-order'

const T = {
  ar: {
    reviews: (n) => `(${n} تقييم)`,
    years: (n) => `${n} سنة خبرة`,
    next: 'أقرب موعد:',
    fee: 'الكشفية',
    profile: 'الملف',
    book: 'احجز',
    rating: (r, n) => `التقييم ${r} من 5، ${n} تقييم`,
  },
  en: {
    reviews: (n) => `(${n} reviews)`,
    years: (n) => `${n} yrs`,
    next: 'Next:',
    fee: 'Consultation',
    profile: 'Profile',
    book: 'Book',
    rating: (r, n) => `Rated ${r} out of 5, ${n} reviews`,
  },
}

/** Doctor photo (Avatar Image) → falls back to the Avatar Icon type: `user` on the brand gradient. */
function DoctorAvatar({ photo, size }) {
  return (
    <Avatar size={size}>
      {photo && <AvatarImage src={photo} alt="" />}
      <AvatarFallback className="bg-linear-135 from-gradient-from to-gradient-to text-primary-foreground">
        <Icon name="user" size={size === 'lg' ? 24 : 20} />
      </AvatarFallback>
    </Avatar>
  )
}

/** Amber star + rating + review count (warning = amber; gold is offers only). */
export function RatingLine({ rating, reviews, children, className }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  return (
    <div className={cn('flex flex-wrap items-center gap-1 type-body-sm text-muted-foreground', className)}>
      <Icon name="star-1" size={16} className="text-warning" />
      <span className="sr-only">{t.rating(rating, reviews)}</span>
      <span aria-hidden="true" className="type-label-sm text-foreground tabular-nums">{rating}</span>
      <span aria-hidden="true">{t.reviews(reviews)}</span>
      {children}
    </div>
  )
}

/**
 * Doctor Card (Figma 38:263). layout 'grid' (296×376 · Grid LTR 38:124 / RTL 38:179) | 'list' (358 · List LTR 38:232 / RTL 38:248).
 * Grid: Avatar lg + name (Label) / specialty (Body sm muted) · amber rating · years · languages (translate) ·
 * next-slot pill (success-soft, calendar-tick) · fee (Body sm muted + Price Tag) · spacer · Profile (Outline) + Book (primary,
 * rightmost in both languages). List: Avatar 40 + name/specialty/rating + chevron at the logical end; the whole row is one link.
 * States: hover shadow-md + border-primary/40; focus-visible ring 2 px offset 2 (on the card, from its name link).
 * Grid: the name is the card link (stretched over the card); the two buttons sit above it.
 * Copy props: name, specialty, languages, nextSlot ("Today 4:30 PM" / «اليوم 4:30 م»), fee in halalas, years, rating, reviews.
 */
export function DoctorCard({
  layout = 'grid',
  name,
  specialty,
  photo,
  rating,
  reviews,
  years,
  languages,
  nextSlot,
  fee,
  href = '#',
  onProfile,
  onBook,
  profileLabel,
  bookLabel,
  className,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const cardBase = cn(
    'relative rounded-xl border border-border bg-card text-card-foreground shadow-sm transition-[box-shadow,border-color]',
    'hover:border-primary/40 hover:shadow-md',
    'has-[[data-card-link]:focus-visible]:ring-2 has-[[data-card-link]:focus-visible]:ring-ring has-[[data-card-link]:focus-visible]:ring-offset-2 has-[[data-card-link]:focus-visible]:ring-offset-background',
  )

  if (layout === 'list') {
    return (
      <div data-slot="doctor-card" data-layout="list" className={cn(cardBase, 'flex w-full max-w-[358px] items-center gap-3 p-4', className)} {...props}>
        <DoctorAvatar photo={photo} size="default" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <a href={href} data-card-link className="truncate type-label text-foreground outline-none after:absolute after:inset-0 after:rounded-xl">
            {name}
          </a>
          <span className="truncate type-body-sm text-muted-foreground">{specialty}</span>
          {rating != null && <RatingLine rating={rating} reviews={reviews} />}
        </div>
        <Icon name="arrow-right-2" size={20} className="text-muted-foreground" />
      </div>
    )
  }

  const actions = primaryRightmost(
    [
      <Button key="p" variant="outline" className="relative z-10 flex-1" onClick={onProfile}>
        {profileLabel ?? t.profile}
      </Button>,
      <Button key="b" className="relative z-10 flex-1" onClick={onBook}>
        {bookLabel ?? t.book}
      </Button>,
    ],
    locale,
  )

  return (
    <div
      data-slot="doctor-card"
      data-layout="grid"
      className={cn(cardBase, 'flex h-full min-h-[376px] w-full max-w-[296px] flex-col gap-3.5 overflow-hidden p-5', className)}
      {...props}
    >
      <div className="flex items-center gap-3">
        <DoctorAvatar photo={photo} size="lg" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <a href={href} data-card-link className="type-label text-foreground outline-none after:absolute after:inset-0 after:rounded-xl">
            {name}
          </a>
          <span className="type-body-sm text-muted-foreground">{specialty}</span>
        </div>
      </div>
      {rating != null && (
        <RatingLine rating={rating} reviews={reviews}>
          {years != null && (
            <>
              <span aria-hidden="true">·</span>
              <span>{t.years(years)}</span>
            </>
          )}
        </RatingLine>
      )}
      {languages && (
        <div className="flex items-center gap-1.5 type-body-sm text-muted-foreground">
          <Icon name="translate" size={16} />
          <span>{languages}</span>
        </div>
      )}
      {nextSlot && (
        <div className="flex w-fit items-center gap-1.5 rounded-md bg-success-soft px-2.5 py-1.5 type-label-sm text-success-soft-foreground">
          <Icon name="calendar-tick" size={16} />
          <span>
            {t.next} <bdi>{nextSlot}</bdi>
          </span>
        </div>
      )}
      {fee != null && (
        <div className="flex items-center gap-2">
          <span className="type-body-sm text-muted-foreground">{t.fee}</span>
          <PriceTag amount={fee} decimals="auto" />
        </div>
      )}
      <div className="flex-1" />
      <div className="flex w-full gap-2">{actions}</div>
    </div>
  )
}
