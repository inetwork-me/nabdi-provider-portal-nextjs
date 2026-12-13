'use client'

import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination'

/**
 * Pager (Figma Pagination 24:321).
 * variant: 'default' (Prev · pages · Next) | 'compact' (two Outline icon buttons + «صفحة 2 من 10») |
 *          'responsive' (default: compact below lg — the 768 frames use it — default from lg).
 * page is 1-based. Give onPageChange(page) for buttons, or getHref(page) for links (linkAs = Link component).
 * With 2 pages there is no ellipsis/last page (just 1 2).
 */
const COPY = {
  ar: { prev: 'السابق', next: 'التالي', prevPage: 'الصفحة السابقة', nextPage: 'الصفحة التالية', of: (p, n) => `صفحة ${p} من ${n}`, nav: 'الصفحات', more: 'صفحات ثانية', page: (p) => `صفحة ${p}` },
  en: { prev: 'Previous', next: 'Next', prevPage: 'Previous page', nextPage: 'Next page', of: (p, n) => `Page ${p} of ${n}`, nav: 'Pagination', more: 'More pages', page: (p) => `Page ${p}` },
}

/** [1, 2, 3, '…', 10] style list: first, last, current ±1. */
export function pageList(page, count) {
  if (count <= 1) return [1]
  const set = new Set([1, count, page - 1, page, page + 1].filter((p) => p >= 1 && p <= count))
  if (page <= 2) set.add(3)
  if (page >= count - 1) set.add(count - 2)
  const sorted = [...set].filter((p) => p >= 1 && p <= count).sort((a, b) => a - b)
  const out = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push(p - sorted[i - 1] === 2 ? p - 1 : `gap-${p}`)
    out.push(p)
  })
  return out
}

function Default({ page, pageCount, onPageChange, getHref, linkAs, t, className }) {
  const go = (p) => (onPageChange ? { onClick: () => onPageChange(p) } : {})
  const href = (p) => (getHref ? getHref(p) : undefined)
  return (
    <Pagination aria-label={t.nav} className={className}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious label={t.prev} disabled={page <= 1} href={href(page - 1)} as={linkAs} {...(page > 1 ? go(page - 1) : {})} />
        </PaginationItem>
        {pageList(page, pageCount).map((p) =>
          typeof p === 'string' ? (
            <PaginationItem key={p}>
              <PaginationEllipsis label={t.more} />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink isActive={p === page} href={href(p)} as={getHref ? linkAs : undefined} aria-label={t.page(p)} {...go(p)}>
                {p}
              </PaginationLink>
            </PaginationItem>
          ),
        )}
        <PaginationItem>
          <PaginationNext label={t.next} disabled={page >= pageCount} href={href(page + 1)} as={linkAs} {...(page < pageCount ? go(page + 1) : {})} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}

function IconNav({ dir, label, disabled, onClick, href, linkAs: L = 'a' }) {
  const icon = <Icon name={dir === 'prev' ? 'arrow-left-2' : 'arrow-right-2'} size={16} />
  const btn =
    href && !disabled ? (
      <Button variant="outline" size="icon" asChild aria-label={label} className="max-md:size-11">
        <L href={href}>{icon}</L>
      </Button>
    ) : (
      <Button variant="outline" size="icon" aria-label={label} disabled={disabled} onClick={onClick} className="max-md:size-11">
        {icon}
      </Button>
    )
  return disabled ? btn : <SimpleTooltip label={label}>{btn}</SimpleTooltip>
}

function Compact({ page, pageCount, onPageChange, getHref, linkAs, t, className }) {
  return (
    <nav aria-label={t.nav} className={cn('flex items-center justify-center gap-3', className)}>
      <IconNav dir="prev" label={t.prevPage} disabled={page <= 1} onClick={() => onPageChange?.(page - 1)} href={getHref?.(page - 1)} linkAs={linkAs} />
      <span className="type-body-sm text-muted-foreground tabular-nums" aria-live="polite">
        {t.of(page, pageCount)}
      </span>
      <IconNav dir="next" label={t.nextPage} disabled={page >= pageCount} onClick={() => onPageChange?.(page + 1)} href={getHref?.(page + 1)} linkAs={linkAs} />
    </nav>
  )
}

export function Pager({ variant = 'responsive', page, pageCount, onPageChange, getHref, linkAs, className }) {
  const locale = useLocale()
  const t = COPY[locale] ?? COPY.en
  const props = { page, pageCount, onPageChange, getHref, linkAs, t }
  if (pageCount <= 1) return null
  if (variant === 'default') return <Default {...props} className={className} />
  if (variant === 'compact') return <Compact {...props} className={className} />
  return (
    <div className={className}>
      <Compact {...props} className="lg:hidden" />
      <Default {...props} className="hidden lg:flex" />
    </div>
  )
}
