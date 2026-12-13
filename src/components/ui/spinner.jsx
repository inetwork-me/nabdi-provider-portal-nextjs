import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Loader } from '@/components/icons'

const LABEL = { ar: 'جاري التحميل', en: 'Loading' }
const SIZES = { sm: 12, default: 16, lg: 20, xl: 28 }

/**
 * Spinner (Figma 13:243): Iconsax-style loader arc, currentColor, sizes sm 12 · default 16 · lg 20 · xl 28.
 * `decorative` hides it from assistive tech (e.g. inside a loading Button that already has aria-busy).
 */
function Spinner({ className, size = 'default', decorative = false, label, ...props }) {
  const locale = useLocale()
  const px = typeof size === 'number' ? size : SIZES[size] ?? 16
  const a11y = decorative
    ? { 'aria-hidden': true }
    : { role: 'status', 'aria-label': label ?? LABEL[locale] ?? LABEL.en }
  return (
    <Loader
      data-slot="spinner"
      size={px}
      strokeWidth={2}
      className={cn('animate-spin', className)}
      {...a11y}
      {...props}
    />
  )
}

export { Spinner }
