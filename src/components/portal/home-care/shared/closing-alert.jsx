'use client'

// v1.1 #10 Home care «closing down» (file B section 2046:10624: Care plans 1440 2046:10638 / 768 2046:10880, Dispatch
// 2046:11104; EN 2049:11550 / 2049:12016 / 2049:12426). A full-width Warning Alert right after the Tabs row, one per
// branch of the session scope where Home care is switched off but open visits / plans still run:
//   title «الرعاية المنزلية مقفلة بفرع العزيزية» / "Home care is closed at Al Aziziyah branch"
//   body  «فيه 4 زيارات مفتوحة تكمل لين تخلص، وما تقدر تضيف زيارات أو خطط جديدة. ترجّعها من بيانات المنشأة › الفروع.»
//         (AR plural: 1 «زيارة وحدة», 2 «زيارتين», 3–10 «زيارات», 11+ «زيارة»).
// Data: useClosingBranches('home-care') → [{ id, name: { ar, en }, openVisits }]. Renders nothing when none.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { useClosingBranches } from '@/components/portal/pages/page-context'

export function HomeCareClosingAlert() {
  const t = useTranslations('homeCare.closing')
  const locale = useLocale()
  const branches = useClosingBranches('home-care')
  if (!branches.length) return null
  return branches.map((b) => (
    <Alert key={b.id} variant="warning" data-slot="closing-alert">
      <AlertTitle>{t('title', { branch: pick(b.name, locale) ?? '' })}</AlertTitle>
      <AlertDescription>{t('body', { count: b.openVisits ?? 0 })}</AlertDescription>
    </Alert>
  ))
}
