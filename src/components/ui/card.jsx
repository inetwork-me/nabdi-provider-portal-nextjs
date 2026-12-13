import { cn } from '@/lib/utils'

/**
 * Card (Figma 14:146): rounded-xl border bg-card shadow-sm, p-6 (p-4 below md), gap-6 (Supply cards use gap-4: className="gap-4").
 * Equal-height rows: put cards in a grid (they stretch) and add className="h-full" where the parent is not a grid;
 * CardFooter has mt-auto, so it stays pinned to the bottom.
 */
function Card({ className, ...props }) {
  return (
    <div
      data-slot="card"
      className={cn('flex flex-col gap-6 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm md:p-6', className)}
      {...props}
    />
  )
}

function CardHeader({ className, ...props }) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        'grid auto-rows-min grid-rows-[auto_auto] items-start gap-x-4 gap-y-0.5 has-data-[slot=card-action]:grid-cols-[1fr_auto]',
        className,
      )}
      {...props}
    />
  )
}

function CardTitle({ className, as: Comp = 'h3', ...props }) {
  return <Comp data-slot="card-title" className={cn('type-title text-foreground', className)} {...props} />
}

function CardDescription({ className, ...props }) {
  return <p data-slot="card-description" className={cn('type-body-sm text-muted-foreground', className)} {...props} />
}

/** Header action at the logical end (e.g. Outline sm Button or a trend Badge). */
function CardAction({ className, ...props }) {
  return (
    <div
      data-slot="card-action"
      className={cn('col-start-2 row-span-2 row-start-1 flex items-center gap-2 self-start justify-self-end', className)}
      {...props}
    />
  )
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={cn('min-w-0', className)} {...props} />
}

/** Footer pinned to the bottom. For button pairs use <ActionGroup> (page-header.jsx) so the primary is rightmost. */
function CardFooter({ className, ...props }) {
  return <div data-slot="card-footer" className={cn('mt-auto flex items-center gap-2', className)} {...props} />
}

export { Card, CardHeader, CardFooter, CardTitle, CardAction, CardDescription, CardContent }
