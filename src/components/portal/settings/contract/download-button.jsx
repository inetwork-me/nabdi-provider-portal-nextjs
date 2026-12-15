'use client'

// «حمّل العقد» (Outline sm, document-download; map §1.3, Q36): opens the A4 print view in a new tab (Wave 5 D16).
import { useLocale, useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'

export function DownloadContractButton() {
  const t = useTranslations('settings.actions')
  const locale = useLocale()
  return (
    <Button variant="outline" size="sm" asChild>
      <a href={`/${locale}/print/settings/contract`} target="_blank" rel="noopener">
        <Icon name="document-download" size={16} />
        {t('downloadContract')}
      </a>
    </Button>
  )
}
