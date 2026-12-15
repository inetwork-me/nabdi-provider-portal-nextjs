'use client'

// Shared pieces of the Dashboard cards (Wave 7 map §2.3–§2.7): the card head (Title + count / Badge at the end), the
// inline card error («ما قدرنا نجيب هالجزء» + «جرّب مرة ثانية», map §2.7: one read failing never fails the page),
// a role-gated link button (visible + disabled with the tooltip when the role lacks the flow, brief §6g), the
// small formatting hook, and the 5-star row. DS parts only (Card, Button, Badge, Tooltip, Icon).
import * as React from 'react'
import { useRouter } from 'next/navigation'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { formatMoney } from '@/lib/money'
import { formatTime, pick } from '@/lib/format'
import { addDays } from '@/lib/dates'
import { dayOf } from '@/lib/domain/bookings'
import { hijriDay } from '@/components/portal/bookings/requests/format'
import { useAllowed } from '@/components/portal/bookings/requests/gated-button'

/** A Dashboard card: DS Card, h-full (equal-height rows), gap-4, foot pinned with <CardFoot>. */
export function DashCard({ className, children, ...props }) {
  return (
    <Card className={cn('h-full min-w-0 gap-4', className)} {...props}>
      {children}
    </Card>
  )
}

/** Head: Title at the start, `end` (count caption or Badge) at the end. */
export function CardHead({ title, end, id }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 id={id} className="type-title text-foreground">
        {title}
      </h2>
      {end}
    </div>
  )
}

/** Buttons row pinned to the bottom (start-aligned as drawn). */
export function CardFoot({ children, className }) {
  return <div className={cn('mt-auto flex flex-wrap items-center gap-2 pt-2', className)}>{children}</div>
}

/** Inline error for one card (section = { error: true }). */
export function CardError({ title, className }) {
  const t = useTranslations('dashboard.cardError')
  const router = useRouter()
  return (
    <DashCard className={className} aria-label={title}>
      {title && <CardHead title={title} />}
      <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
        <span className="flex size-10 items-center justify-center rounded-full bg-destructive-soft text-destructive" aria-hidden="true">
          <Icon name="danger" size={20} />
        </span>
        <p className="type-body-sm text-muted-foreground">{t('title')}</p>
        <Button variant="outline" size="sm" onClick={() => router.refresh()}>
          <Icon name="refresh" size={16} />
          {t('retry')}
        </Button>
      </div>
    </DashCard>
  )
}

/**
 * Outline link button gated by a flow: allowed → Link; else visible, disabled, tooltip «ما عندك صلاحية لهالإجراء.»
 * hide: render nothing instead (the target module is hidden for the role).
 */
export function GatedLink({ href, flow, need = 'any', icon, variant = 'outline', hide = false, children, className }) {
  const ok = useAllowed(flow, need)
  const tc = useTranslations('common.errors')
  if (hide) return null
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {children}
    </>
  )
  if (!flow || ok) {
    return (
      <Button variant={variant} size="sm" className={className} asChild>
        <Link href={href}>{content}</Link>
      </Button>
    )
  }
  const reason = tc('forbidden')
  return (
    <SimpleTooltip label={reason}>
      <span tabIndex={0} role="button" aria-disabled="true" aria-label={`${typeof children === 'string' ? children : ''}. ${reason}`} className="inline-flex rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Button variant={variant} size="sm" disabled tabIndex={-1} aria-hidden="true" className={className}>
          {content}
        </Button>
      </span>
    </SimpleTooltip>
  )
}

/** Formatting used across the cards: money (no currency, the copy carries «ر.س» / "SAR"), times, Hijri days. */
export function useDashFormat() {
  const locale = useLocale()
  return React.useMemo(
    () => ({
      locale,
      pick: (x) => pick(x, locale),
      money: (h) => formatMoney(h ?? 0, locale, { currency: false }),
      time: (iso) => formatTime(iso, locale),
      /** «الأحد 11 رجب» / "Sun 11 Rajab" */
      day: (iso) => hijriDay(iso, locale),
      /** «11 رجب» / "11 Rajab" */
      dayShort: (iso) => hijriDay(iso, locale, { weekday: false }),
      /** «اليوم» / «بكرة» / «الإثنين 5 رجب» relative to `now` (ISO). */
      relDay: (iso, now, t) => {
        const d = dayOf(iso)
        const today = dayOf(now)
        if (d === today) return t('today')
        if (d === addDays(today, 1)) return t('tomorrow')
        return hijriDay(iso, locale)
      },
    }),
    [locale],
  )
}

/** 5 outline stars (amber, never gold), the first `value` (rounded) coloured. Decorative; label via `label`. */
export function Stars({ value = 0, size = 16, label, className }) {
  const n = Math.round(value)
  return (
    <span role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn('inline-flex items-center gap-0.5', className)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Icon key={i} name="star-1" size={size} aria-hidden="true" className={cn('shrink-0', i < n ? 'text-warning' : 'text-muted-foreground/40')} />
      ))}
    </span>
  )
}
