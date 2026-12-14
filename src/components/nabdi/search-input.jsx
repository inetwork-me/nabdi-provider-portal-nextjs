'use client'

import { useEffect, useRef } from 'react'
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Kbd } from '@/components/ui/kbd'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'

const T = {
  ar: { placeholder: 'دوّر على منتج، تشغيلة أو طلب', label: 'بحث' },
  en: { placeholder: 'Search products, batches or orders', label: 'Search' },
}

/**
 * Input Group · Search (Figma 10:84): search-normal-1 + input + ⌘K Kbd at the end.
 * shortcut=true shows the Kbd and focuses the field on ⌘K / Ctrl+K (pass onShortcut to open a Command dialog instead).
 * shortcut="hint" only shows the drawn Kbd (no key listener) — for a page search under the header search, which owns ⌘K.
 * onChange receives the input event (like a native input).
 */
export function SearchInput({
  placeholder,
  value,
  onChange,
  shortcut = true,
  onShortcut,
  className,
  size = 'default',
  'aria-label': ariaLabel,
  ...props
}) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const ref = useRef(null)

  useEffect(() => {
    if (!shortcut || shortcut === 'hint') return
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (onShortcut) onShortcut()
        else ref.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut, onShortcut])

  return (
    <InputGroup size={size} className={className}>
      <InputGroupAddon>
        <Icon name="search-normal-1" />
      </InputGroupAddon>
      <InputGroupInput
        ref={ref}
        type="search"
        role="searchbox"
        value={value}
        onChange={onChange}
        placeholder={placeholder ?? t.placeholder}
        aria-label={ariaLabel ?? placeholder ?? t.label}
        className="[&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
      {shortcut && (
        <InputGroupAddon align="inline-end" className={shortcut === 'hint' ? 'max-lg:hidden' : undefined}>
          <Kbd>⌘K</Kbd>
        </InputGroupAddon>
      )}
    </InputGroup>
  )
}
