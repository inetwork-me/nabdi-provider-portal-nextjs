'use client'

// «كلّم الدعم» anywhere in the app (Wave 6 Q39): opens the Support dialog through useSupport() (the provider is mounted
// in the (app) layout); outside a provider it falls back to a link to /help?support=1 (the Help page opens it on load).
//   <SupportButton />                                  Outline, headphone + «كلّم الدعم»
//   <SupportButton variant="default" preset={{ topic: 'finance' }}>…</SupportButton>
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useSupport } from './support-provider'

export function SupportButton({ variant = 'outline', size, preset, icon = 'headphone', className, children }) {
  const tc = useTranslations('common.states')
  const support = useSupport()
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {children ?? tc('contactSupport')}
    </>
  )
  if (!support)
    return (
      <Button variant={variant} size={size} className={className} asChild>
        <Link href={preset?.topic ? `/help?support=1&topic=${preset.topic}` : '/help?support=1'}>{content}</Link>
      </Button>
    )
  return (
    <Button variant={variant} size={size} className={className} onClick={() => support.open(preset ?? null)}>
      {content}
    </Button>
  )
}
