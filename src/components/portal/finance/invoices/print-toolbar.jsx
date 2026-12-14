'use client'

// Print view toolbar (D16; hidden when printing): «اطبع» + a hint to save as PDF. With ?print=1 (Download PDF / Print
// from the portal) the print window opens once on load.
import * as React from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'

export function PrintToolbar() {
  const t = useTranslations('finance.print')
  const auto = useSearchParams().get('print') === '1'
  React.useEffect(() => {
    if (!auto) return
    const id = setTimeout(() => window.print(), 300)
    return () => clearTimeout(id)
  }, [auto])
  return (
    <div role="toolbar" aria-label={t('toolbar')} className="mb-6 flex items-center justify-between gap-4 print:hidden">
      <p className="type-caption text-muted-foreground">{t('hint')}</p>
      <Button onClick={() => window.print()}>
        <Icon name="printer" size={16} />
        {t('print')}
      </Button>
    </div>
  )
}
