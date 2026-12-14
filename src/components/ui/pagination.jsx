import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'

/**
 * Pagination primitives (Figma 24:321). Prefer <Pager> (src/components/nabdi/pager.jsx), which builds the page list.
 * Page cell size-9 rounded-md Label sm; active bg-primary-soft border-primary text-primary.
 * Prev/Next = Outline sm Buttons with text; arrows point outward and mirror in RTL.
 */
function Pagination({ className, ...props }) {
  return <nav role="navigation" data-slot="pagination" className={cn('flex w-full justify-center', className)} {...props} />
}

function PaginationContent({ className, ...props }) {
  return <ul data-slot="pagination-content" className={cn('flex flex-row flex-wrap items-center justify-center gap-1', className)} {...props} />
}

function PaginationItem(props) {
  return <li data-slot="pagination-item" {...props} />
}

const cellCls =
  'inline-flex size-9 items-center justify-center rounded-md border border-transparent type-label-sm tabular-nums text-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:size-11 ' +
  'aria-[current=page]:border-primary aria-[current=page]:bg-primary-soft aria-[current=page]:text-primary'

/** A page number. Renders <a> when href is given, else <button>. */
function PaginationLink({ className, isActive, href, as, ...props }) {
  const Comp = as ?? (href ? 'a' : 'button')
  return (
    <Comp
      href={href}
      type={Comp === 'button' ? 'button' : undefined}
      aria-current={isActive ? 'page' : undefined}
      data-slot="pagination-link"
      data-active={isActive || undefined}
      className={cn(cellCls, className)}
      {...props}
    />
  )
}

function PrevNext({ dir, label, href, as, disabled, className, ...props }) {
  const icon = <Icon name={dir === 'prev' ? 'arrow-left-2' : 'arrow-right-2'} size={16} />
  const inner = dir === 'prev' ? <>{icon}{label}</> : <>{label}{icon}</>
  if (href && !disabled) {
    const Comp = as ?? 'a'
    return (
      <Button variant="outline" size="sm" asChild className={cn('max-lg:h-11', className)}>
        <Comp href={href} rel={dir} {...props}>
          {inner}
        </Comp>
      </Button>
    )
  }
  return (
    <Button variant="outline" size="sm" disabled={disabled} className={cn('max-lg:h-11', className)} {...props}>
      {inner}
    </Button>
  )
}

function PaginationPrevious({ label = 'Previous', ...props }) {
  return <PrevNext dir="prev" label={label} {...props} />
}

function PaginationNext({ label = 'Next', ...props }) {
  return <PrevNext dir="next" label={label} {...props} />
}

function PaginationEllipsis({ className, label = 'More pages', ...props }) {
  return (
    <span data-slot="pagination-ellipsis" className={cn('flex size-9 items-center justify-center text-muted-foreground', className)} {...props}>
      <Icon name="more" size={16} />
      <span className="sr-only">{label}</span>
    </span>
  )
}

export { Pagination, PaginationContent, PaginationLink, PaginationItem, PaginationPrevious, PaginationNext, PaginationEllipsis }
