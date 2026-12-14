// Payment method badge (Outline, map §2.2): mada · بطاقة · Apple Pay · تمارا (+ «· 4 دفعات» with instalments) · نقدي.
// GatewayLabel: plain text «ماي فاتورة» / «تمارا» / «بالعيادة». Server and client safe. Names stay LTR inside Arabic (<bdi>,
// map §12.4 Apple Pay bidi bug).
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { normalizeMethod } from '@/lib/domain/finance'

export function MethodBadge({ method, className }) {
  const t = useTranslations('finance.methods')
  const m = normalizeMethod(method)
  if (!m) return null
  return (
    <Badge variant="outline" data-method={m} className={className}>
      <bdi>{t(m)}</bdi>
    </Badge>
  )
}

export function MethodLabel({ method }) {
  const t = useTranslations('finance.methods')
  const m = normalizeMethod(method)
  return m ? <bdi>{t(m)}</bdi> : null
}

export function GatewayLabel({ gateway }) {
  const t = useTranslations('finance.gateways')
  return gateway ? <bdi>{t(gateway)}</bdi> : null
}
