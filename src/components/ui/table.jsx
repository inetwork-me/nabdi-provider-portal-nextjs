import { cn } from '@/lib/utils'

/**
 * Table (Figma 14:1064 Table + 14:877 Table Row).
 * Header row h-10 bg-muted, Label xs muted. Body rows h-15 (60), hover bg-muted/50, selected bg-accent (data-state="selected").
 * Cells px-3, items centred. Numbers, dates and codes stay LTR (<bdi>). Below md use DataTable (stacked cards).
 */
function Table({ className, containerClassName, ...props }) {
  return (
    <div data-slot="table-container" className={cn('relative w-full overflow-x-auto', containerClassName)}>
      <table data-slot="table" className={cn('w-full caption-bottom border-collapse type-body-sm', className)} {...props} />
    </div>
  )
}

function TableHeader({ className, ...props }) {
  return <thead data-slot="table-header" className={cn('bg-muted [&_tr]:border-b [&_tr]:hover:bg-transparent', className)} {...props} />
}

function TableBody({ className, ...props }) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

function TableFooter({ className, ...props }) {
  return <tfoot data-slot="table-footer" className={cn('border-t bg-muted/50 type-label-sm [&>tr]:last:border-b-0', className)} {...props} />
}

function TableRow({ className, ...props }) {
  return (
    <tr
      data-slot="table-row"
      className={cn(
        'border-b border-border transition-colors hover:bg-muted/50 data-[state=selected]:bg-accent data-[state=selected]:hover:bg-accent',
        className,
      )}
      {...props}
    />
  )
}

function TableHead({ className, ...props }) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        'h-10 px-3 text-start align-middle type-label-xs whitespace-nowrap text-muted-foreground [&:has([role=checkbox])]:w-11',
        className,
      )}
      {...props}
    />
  )
}

function TableCell({ className, ...props }) {
  return (
    <td
      data-slot="table-cell"
      className={cn('h-15 px-3 align-middle text-foreground [&:has([role=checkbox])]:w-11', className)}
      {...props}
    />
  )
}

function TableCaption({ className, ...props }) {
  return <caption data-slot="table-caption" className={cn('mt-4 type-body-sm text-muted-foreground', className)} {...props} />
}

export { Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption }
