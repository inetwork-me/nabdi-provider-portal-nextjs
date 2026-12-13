import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Empty (Figma 13:291): icon wrap size-12 primary-soft (24 px icon), Title, Body sm muted description, action.
 * <Empty icon="box" title="…" description="…" action={<Button>…</Button>} />
 * or compose: <Empty><EmptyMedia icon="box" /><EmptyTitle/>…</Empty>. Max 360 wide by default (override with className).
 */
function Empty({ className, icon, title, description, action, children, ...props }) {
  return (
    <div
      data-slot="empty"
      className={cn('mx-auto flex w-full max-w-[360px] flex-col items-center gap-3 px-6 py-8 text-center', className)}
      {...props}
    >
      {icon && <EmptyMedia icon={icon} />}
      {(title || description) && (
        <EmptyHeader>
          {title && <EmptyTitle>{title}</EmptyTitle>}
          {description && <EmptyDescription>{description}</EmptyDescription>}
        </EmptyHeader>
      )}
      {children}
      {action && <EmptyContent>{action}</EmptyContent>}
    </div>
  )
}

function EmptyHeader({ className, ...props }) {
  return <div data-slot="empty-header" className={cn('flex flex-col items-center gap-1', className)} {...props} />
}

function EmptyMedia({ className, icon, children, ...props }) {
  return (
    <div
      data-slot="empty-icon"
      className={cn('flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft p-3 text-primary', className)}
      {...props}
    >
      {icon ? <Icon name={icon} size={24} /> : children}
    </div>
  )
}

function EmptyTitle({ className, ...props }) {
  return <div data-slot="empty-title" className={cn('type-title text-foreground', className)} {...props} />
}

function EmptyDescription({ className, ...props }) {
  return <div data-slot="empty-description" className={cn('type-body-sm text-muted-foreground text-balance', className)} {...props} />
}

function EmptyContent({ className, ...props }) {
  return <div data-slot="empty-content" className={cn('mt-1 flex flex-wrap items-center justify-center gap-2', className)} {...props} />
}

export { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, EmptyMedia }
