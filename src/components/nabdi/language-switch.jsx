'use client'

// Nabdi Language Switch (DS 28:796): shows the OTHER language in its own script ("English" on AR pages,
// «العربية» on EN pages) with a `lang` attribute. Keeps the route, query and scroll; swaps the locale through the
// next-intl router (which also sets the NEXT_LOCALE cookie; <html lang dir> come from the [locale] layout).
// Box: h-[38px] px-3 gap-1.5 rounded-md bg-card border border-input shadow-xs; global 16 muted at the start.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

const OTHER = {
  ar: { locale: 'en', label: 'English', aria: 'Switch to English' },
  en: { locale: 'ar', label: 'العربية', aria: 'التبديل إلى العربية' },
}

export function LanguageSwitch({ className, ...props }) {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const [pending, startTransition] = React.useTransition()
  const other = OTHER[locale] ?? OTHER.ar

  const onClick = () => {
    const query = Object.fromEntries(new URLSearchParams(window.location.search))
    startTransition(() => {
      router.replace({ pathname, query }, { locale: other.locale, scroll: false })
    })
  }

  return (
    <button
      type="button"
      onClick={onClick}
      lang={other.locale}
      aria-label={other.aria}
      aria-busy={pending || undefined}
      data-slot="language-switch"
      className={cn(
        'inline-flex h-[38px] shrink-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 text-foreground shadow-xs outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 max-lg:h-11 max-sm:w-11 max-sm:justify-center max-sm:px-0',
        className,
      )}
      {...props}
    >
      <Icon name="global" size={16} className="text-muted-foreground" />
      <span
        // < 640: icon only (v1.1 #18 phone header); the button keeps its aria-label.
        className="type-label-sm max-sm:hidden"
        dir={other.locale === 'ar' ? 'rtl' : 'ltr'}
        // The label is in the other script: Arabic label uses IBM Plex Sans Arabic, English uses Inter.
        style={{ fontFamily: other.locale === 'ar' ? 'var(--font-arabic)' : 'var(--font-inter), Inter, sans-serif' }}
      >
        {other.label}
      </span>
    </button>
  )
}
