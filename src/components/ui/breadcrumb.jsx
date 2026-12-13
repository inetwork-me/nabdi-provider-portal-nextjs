// Nabdi Breadcrumb (DS 24:218). gap 1.5; links Body sm muted (hover foreground); current page Label sm foreground
// with aria-current. Separator arrow-right-2 14 muted, mirrored in RTL (reads as arrow-left-2 in Arabic).
// Hidden below md (DS rule). Supply 768 frames still show it in the header: 768 is md, so it stays visible there.
import * as React from 'react'
import { Slot } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

function Breadcrumb({ className, hideBelowMd = true, ...props }) {
  return <nav aria-label="breadcrumb" data-slot="breadcrumb" className={cn(hideBelowMd && 'max-md:hidden', 'min-w-0', className)} {...props} />
}

function BreadcrumbList({ className, ...props }) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn('flex min-w-0 flex-wrap items-center gap-1.5 type-body-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

function BreadcrumbItem({ className, ...props }) {
  return <li data-slot="breadcrumb-item" className={cn('inline-flex min-w-0 items-center gap-1.5', className)} {...props} />
}

/** Pass asChild with the next-intl <Link> to keep locale-aware routing. */
function BreadcrumbLink({ asChild, className, ...props }) {
  const Comp = asChild ? Slot.Root : 'a'
  return (
    <Comp
      data-slot="breadcrumb-link"
      className={cn('truncate rounded-sm transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}
      {...props}
    />
  )
}

function BreadcrumbPage({ className, ...props }) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn('truncate type-label-sm text-foreground', className)}
      {...props}
    />
  )
}

function BreadcrumbSeparator({ children, className, ...props }) {
  return (
    <li data-slot="breadcrumb-separator" role="presentation" aria-hidden="true" className={cn('inline-flex text-muted-foreground', className)} {...props}>
      {children ?? <Icon name="arrow-right-2" size={14} />}
    </li>
  )
}

function BreadcrumbEllipsis({ className, label = 'More', ...props }) {
  return (
    <span data-slot="breadcrumb-ellipsis" role="presentation" aria-hidden="true" className={cn('flex size-8 items-center justify-center', className)} {...props}>
      <Icon name="more" size={16} />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator, BreadcrumbEllipsis }
