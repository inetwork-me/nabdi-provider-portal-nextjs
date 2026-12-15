'use client'

// Copy Field (DS 133:597): State Default | Copied × Size default | xl. Read-only value with a copy action (booking link,
// IBAN for support). Muted box, radius-md; the Outline sm «انسخ» (copy 16) sits at the START (right in Arabic, left in
// English); the value stays LTR, one line, truncates (Inter Body sm). Copied: icon → tick-circle (success), label
// «انتسخ» for ~2 s, then back (announced via aria-live). The caller adds the toast through onCopied.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'

export const COPIED_MS = 2000

/**
 * Props: { value, size: 'default' | 'xl', copyLabel, copiedLabel, onCopied(value), onError(err), 'aria-label' (names the
 *          value, e.g. «رابط الحجز»), buttonProps (e.g. { 'data-tour': 'channel-copy' }), disabled, className }
 */
export function CopyField({
  value,
  size = 'default',
  copyLabel,
  copiedLabel,
  onCopied,
  onError,
  'aria-label': ariaLabel,
  buttonProps,
  disabled,
  className,
}) {
  const t = useTranslations('common')
  const [copied, setCopied] = React.useState(false)
  const timer = React.useRef(null)
  React.useEffect(() => () => clearTimeout(timer.current), [])
  const xl = size === 'xl'

  const copy = async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard')
      await navigator.clipboard.writeText(String(value ?? ''))
      setCopied(true)
      clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), COPIED_MS)
      onCopied?.(value)
    } catch (err) {
      onError?.(err)
    }
  }

  return (
    <div
      data-slot="copy-field"
      role={ariaLabel ? 'group' : undefined}
      aria-label={ariaLabel}
      data-state={copied ? 'copied' : 'idle'}
      className={cn('flex w-full min-w-0 items-center gap-2 rounded-md bg-muted py-1 ps-1 pe-3', xl ? 'min-h-12' : 'min-h-9', className)}
    >
      <Button
        type="button"
        variant="outline"
        size={xl ? 'lg' : 'sm'}
        disabled={disabled}
        onClick={copy}
        className={cn('gap-1.5 px-3', xl && 'h-11 px-6')}
        {...buttonProps}
      >
        <Icon name={copied ? 'tick-circle' : 'copy'} size={xl ? 20 : 16} className={copied ? 'text-success' : undefined} />
        <span aria-live="polite">{copied ? (copiedLabel ?? t('copied')) : (copyLabel ?? t('copy'))}</span>
      </Button>
      <span
        dir="ltr"
        className="min-w-0 flex-1 truncate text-left type-body-sm text-foreground rtl:text-right"
      >
        {value}
      </span>
    </div>
  )
}
