// Money cell (WAVE5_MAP §12.4): «‎1,265.00 ر.س» / "SAR 1,265.00", Latin digits, LTR-isolated, never wrapped, tabular.
// Server and client safe. halalas: integer; null → «—». tone: 'default' | 'muted' | 'negative' (refund rows: destructive
// text is NOT used, amounts keep foreground; 'negative' only forces the minus sign). currency false → number only
// (table columns headed «(ر.س)»).
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { formatMoney } from '@/lib/money'

export function MoneyCell({ halalas, currency = true, sign = 'auto', tone = 'default', className }) {
  const locale = useLocale()
  if (halalas == null) return <span className={cn('text-muted-foreground', className)}>—</span>
  const value = tone === 'negative' && halalas > 0 ? -halalas : halalas
  return (
    <span className={cn('whitespace-nowrap tabular-nums', tone === 'muted' && 'text-muted-foreground', className)}>
      <bdi>{formatMoney(value, locale, { currency, sign })}</bdi>
    </span>
  )
}
