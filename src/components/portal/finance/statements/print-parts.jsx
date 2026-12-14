// A4 print parts for the settlement + statement print views (D16; builder A). Server components (no hooks): pass the
// locale and `t` = getTranslations('finance'). Hijri first, Gregorian (Latin) beside it; ids / money LTR (<bdi>).
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { formatHijri } from '@/lib/dates'
import { riyadhDate } from '@/lib/domain/settlement'
import { gregDay } from '../top/format'

export const money = (h, locale) => formatMoney(h, locale)
export const twin = (iso, locale) => (iso ? `${formatHijri(riyadhDate(iso), locale)} · ${gregDay(iso)}` : '—')

/** Seller block + title + meta rows. */
export function PrintHeader({ seller, title, sub, meta = [], locale, t }) {
  return (
    <header className="flex flex-col gap-4 border-b border-border pb-5">
      <div className="flex items-start justify-between gap-6">
        <div className="flex flex-col gap-0.5">
          <span className="type-title text-foreground">{pick(seller?.name, locale)}</span>
          {seller?.holder && <span className="type-body-sm text-muted-foreground">{pick(seller.holder, locale)}</span>}
          {seller?.address && <span className="type-caption text-muted-foreground">{pick(seller.address, locale)}</span>}
          <span className="type-caption text-muted-foreground">
            {t('print.vat')}: <bdi dir="ltr">{seller?.vat}</bdi> · {t('print.cr')}: <bdi dir="ltr">{seller?.cr}</bdi>
          </span>
        </div>
        <div className="flex flex-col items-end gap-0.5 text-end">
          <h1 className="type-h3 text-foreground">{title}</h1>
          {sub && <span className="type-body-sm text-muted-foreground">{sub}</span>}
        </div>
      </div>
      {meta.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-8 gap-y-1.5">
          {meta.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="shrink-0 type-caption text-muted-foreground">{k}</dt>
              <dd className="type-label-sm text-end text-foreground">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </header>
  )
}

/** cols: [{ key, label, end? }] · rows: [{ key, cells: { [col]: node } }] */
export function PrintTable({ title, cols, rows, empty, foot }) {
  return (
    <section className="flex flex-col gap-2 break-inside-auto">
      {title && <h2 className="type-label text-foreground">{title}</h2>}
      {rows.length === 0 ? (
        <p className="type-body-sm text-muted-foreground">{empty}</p>
      ) : (
        // Screens narrower than A4 scroll the table, not the page; print keeps the full width.
        <div className="max-w-full overflow-x-auto print:overflow-visible">
          <table className="w-full border-collapse type-caption">
            <thead>
              <tr className="border-b border-border bg-muted">
                {cols.map((c) => (
                  <th key={c.key} className={cn('px-2 py-1.5 text-start font-medium text-muted-foreground', c.end && 'text-end')}>
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key} className="break-inside-avoid border-b border-border">
                  {cols.map((c) => (
                    <td key={c.key} className={cn('px-2 py-1.5 align-top text-foreground', c.end && 'text-end tabular-nums whitespace-nowrap')}>
                      {r.cells[c.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            {foot && (
              <tfoot>
                <tr className="font-semibold">
                  {cols.map((c) => (
                    <td key={c.key} className={cn('px-2 py-1.5', c.end && 'text-end tabular-nums whitespace-nowrap')}>
                      {foot[c.key]}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </section>
  )
}

/** Label / value rows (net breakdown, VAT totals). */
export function PrintSums({ rows, className }) {
  return (
    <dl className={cn('ms-auto flex w-full max-w-[90mm] flex-col gap-1.5', className)}>
      {rows.map(([k, v, strong]) => (
        <div key={k} className={cn('flex justify-between gap-4', strong && 'border-t border-border pt-1.5')}>
          <dt className={strong ? 'type-label text-foreground' : 'type-body-sm text-muted-foreground'}>{k}</dt>
          <dd className={cn('tabular-nums whitespace-nowrap', strong ? 'type-label text-foreground' : 'type-body-sm text-foreground')}>
            <bdi>{v}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function PrintFooter({ t }) {
  return <footer className="mt-6 border-t border-border pt-3 type-caption text-muted-foreground">{t('print.footer')}</footer>
}

export const Ltr = ({ children }) => <bdi dir="ltr">{children}</bdi>
