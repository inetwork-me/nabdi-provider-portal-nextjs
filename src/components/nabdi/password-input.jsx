'use client'

import { useState } from 'react'
import { useLocale } from 'next-intl'
import { Icon } from '@/components/icons'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'

const T = {
  ar: { show: 'اعرض كلمة المرور', hide: 'اخفِ كلمة المرور' },
  en: { show: 'Show password', hide: 'Hide password' },
}

/** Input Group · Password (Figma 10:84): lock + masked value + eye toggle at the end (eye / eye-slash). */
export function PasswordInput({ size = 'default', className, defaultVisible = false, ...inputProps }) {
  const locale = useLocale()
  const t = T[locale] ?? T.en
  const [visible, setVisible] = useState(defaultVisible)
  return (
    <InputGroup size={size} className={className}>
      <InputGroupAddon>
        <Icon name="lock" />
      </InputGroupAddon>
      <InputGroupInput type={visible ? 'text' : 'password'} autoComplete="current-password" dir="auto" {...inputProps} />
      <InputGroupAddon align="inline-end">
        <button
          type="button"
          aria-label={visible ? t.hide : t.show}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
          className="-me-1.5 flex size-7 items-center justify-center rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <Icon name={visible ? 'eye-slash' : 'eye'} />
        </button>
      </InputGroupAddon>
    </InputGroup>
  )
}
