import { Fragment } from 'react'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableCaption } from '@/components/ui/table'

/**
 * DataTable — flexible table built on the Table Row spec (Figma 14:877), for Supply lists.
 *
 * columns: [{ key, header, cell: (row) => node, align: 'start'|'end'|'center', width, hideBelow: 'md'|'lg',
 *             mobile: 'title'|'meta'|'status'|'amount', className }]
 *   - from md (768) up: a real <table> inside a rounded-lg bordered card;
 *   - below md: stacked list cards. Only columns with `mobile` show there:
 *       title (top start) · status (top end; under the title below sm) · meta (lines under the title, muted) · amount (bottom end).
 * rows, getRowKey(row) (default row.id), selectedKeys (Set|array) → selected row state.
 * rowHref(row) → whole row is a link (stretched over the row, focus ring); linkAs = Link component (default: locale-aware next-intl Link).
 * onRowClick(row) → clickable row without a URL (Enter/Space too).
 * rowActions(row) → node in the last cell (e.g. Ghost sm `more` icon button opening a DropdownMenu); sits above the row link.
 * rowLabel(row) → accessible name of the row link (defaults to the title cell's text if it is a string).
 * caption → sr-only table caption. empty → node shown when rows is empty.
 * actionsHideBelow: 'md' | 'lg' → the actions column only from that width (e.g. Bookings List 768 draws no ⋯).
 * headerHideBelow: 'lg' → the header row is visually hidden below lg (kept for screen readers and column widths; Home
 *   care Visits / Practitioners 768 draw no header). cellClassName → extra classes on every body cell (e.g. row height).
 * footer → node drawn as the last row INSIDE the table card (top border; e.g. «يعرض 9 من 32 خدمة» + Pager). Below md
 *   it sits under the stacked cards.
 */
export function TwoLine({ value, caption, className }) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <span className="truncate type-label-sm text-foreground">{value}</span>
      {caption != null && <span className="truncate type-caption text-muted-foreground">{caption}</span>}
    </div>
  )
}

const ALIGN = { start: 'text-start', end: 'text-end', center: 'text-center' }
const HIDE = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell' }
const STRETCH =
  'outline-none after:absolute after:inset-0 after:content-[""] focus-visible:after:ring-[3px] focus-visible:after:ring-inset focus-visible:after:ring-ring/50'

function useKeyHelpers({ getRowKey, selectedKeys }) {
  const keyOf = getRowKey ?? ((r) => r.id)
  const sel = selectedKeys instanceof Set ? selectedKeys : new Set(selectedKeys ?? [])
  return { keyOf, isSel: (r) => sel.has(keyOf(r)) }
}

function RowLink({ href, linkAs: L = Link, label, children }) {
  return (
    <L href={href} aria-label={label} className={cn('text-inherit no-underline', STRETCH)}>
      {children}
    </L>
  )
}

function clickProps(onRowClick, row) {
  if (!onRowClick) return {}
  return {
    tabIndex: 0,
    onClick: (e) => {
      // Clicks on the row's own controls (⋯ menu, checkbox, links) don't open the row.
      const hit = e.target.closest?.('button,a,input,label,[role=menuitem],[role=checkbox]')
      if (hit && hit !== e.currentTarget && e.currentTarget.contains(hit)) return
      onRowClick(row)
    },
    onKeyDown: (e) => {
      if (e.target !== e.currentTarget) return
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onRowClick(row)
      }
    },
    className: 'cursor-pointer outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-ring/50',
  }
}

export function DataTable({
  columns,
  rows,
  getRowKey,
  selectedKeys,
  rowHref,
  linkAs,
  onRowClick,
  rowActions,
  rowLabel,
  actionsHeader,
  actionsHideBelow,
  headerHideBelow,
  cellClassName,
  caption,
  empty,
  footer,
  className,
}) {
  const { keyOf, isSel } = useKeyHelpers({ getRowKey, selectedKeys })
  const titleCol = columns.find((c) => c.mobile === 'title') ?? columns[0]
  const linkCol = titleCol.key
  const labelOf = (r) => rowLabel?.(r) ?? (typeof titleCol.cell?.(r) === 'string' ? titleCol.cell(r) : undefined)

  if (!rows?.length && empty) return <div className={cn('rounded-lg border border-border bg-card', className)}>{empty}</div>

  const mob = (k) => columns.filter((c) => c.mobile === k)

  return (
    <div data-slot="data-table" className={className}>
      {/* md and up: table */}
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
        <Table>
          {caption && <TableCaption className="sr-only">{caption}</TableCaption>}
          <TableHeader>
            <TableRow className={cn(headerHideBelow === 'lg' && 'max-lg:border-0')}>
              {columns.map((c) => (
                <TableHead key={c.key} style={c.width ? { width: c.width } : undefined} className={cn(ALIGN[c.align], HIDE[c.hideBelow], headerHideBelow === 'lg' && 'max-lg:h-0 max-lg:p-0', c.headClassName)}>
                  {headerHideBelow === 'lg' ? <span className="max-lg:sr-only">{c.header}</span> : c.header}
                </TableHead>
              ))}
              {rowActions && (
                <TableHead className={cn('w-12', HIDE[actionsHideBelow], headerHideBelow === 'lg' && 'max-lg:h-0 max-lg:p-0')}>
                  <span className="sr-only">{actionsHeader}</span>
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => {
              const href = rowHref?.(r)
              const cp = !href ? clickProps(onRowClick, r) : {}
              return (
                <TableRow
                  key={keyOf(r)}
                  data-state={isSel(r) ? 'selected' : undefined}
                  aria-selected={selectedKeys ? isSel(r) : undefined}
                  {...cp}
                  className={cn(href && 'relative cursor-pointer', cp.className)}
                >
                  {columns.map((c) => (
                    <TableCell key={c.key} className={cn(ALIGN[c.align], HIDE[c.hideBelow], cellClassName, c.className)}>
                      {href && c.key === linkCol ? (
                        <RowLink href={href} linkAs={linkAs} label={labelOf(r)}>
                          {c.cell ? c.cell(r) : r[c.key]}
                        </RowLink>
                      ) : c.cell ? (
                        c.cell(r)
                      ) : (
                        r[c.key]
                      )}
                    </TableCell>
                  ))}
                  {rowActions && <TableCell className={cn('relative z-10 w-12 px-2 text-end', HIDE[actionsHideBelow], cellClassName)}>{rowActions(r)}</TableCell>}
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
        {footer && <div className="border-t border-border px-5 py-3">{footer}</div>}
      </div>

      {/* below md: stacked list cards */}
      <ul className="flex flex-col gap-3 md:hidden" aria-label={caption}>
        {rows.map((r) => {
          const href = rowHref?.(r)
          const cp = !href ? clickProps(onRowClick, r) : {}
          const cell = (c) => (c.cell ? c.cell(r) : r[c.key])
          return (
            <li
              key={keyOf(r)}
              data-state={isSel(r) ? 'selected' : undefined}
              {...cp}
              className={cn(
                'relative flex min-h-11 flex-col gap-2 rounded-lg border border-border bg-card p-4 shadow-xs data-[state=selected]:bg-accent',
                href && 'hover:bg-muted/50',
                cp.className,
              )}
            >
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  {mob('title').map((c) => (
                    <Fragment key={c.key}>
                      {href ? (
                        <RowLink href={href} linkAs={linkAs} label={labelOf(r)}>
                          {cell(c)}
                        </RowLink>
                      ) : (
                        cell(c)
                      )}
                    </Fragment>
                  ))}
                  {/* < 640 (§6d): the status sits under the main text instead of squeezing it. */}
                  {mob('status').map((c) => (
                    <div key={c.key} className="mt-1.5 sm:hidden">
                      {cell(c)}
                    </div>
                  ))}
                </div>
                {mob('status').map((c) => (
                  <div key={c.key} className="hidden shrink-0 sm:block">
                    {cell(c)}
                  </div>
                ))}
                {rowActions && <div className="relative z-10 -my-1 -me-2 shrink-0">{rowActions(r)}</div>}
              </div>
              {(mob('meta').length > 0 || mob('amount').length > 0) && (
                <div className="flex items-end gap-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 type-body-sm text-muted-foreground">
                    {mob('meta').map((c) => (
                      <div key={c.key} className="min-w-0">
                        {cell(c)}
                      </div>
                    ))}
                  </div>
                  {mob('amount').map((c) => (
                    <div key={c.key} className="shrink-0 text-end type-price text-foreground">
                      {cell(c)}
                    </div>
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {footer && <div className="mt-3 md:hidden">{footer}</div>}
    </div>
  )
}
