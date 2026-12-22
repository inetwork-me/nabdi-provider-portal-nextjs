// DS Plate (Figma 151:725, Data display): a Saudi licence plate, display only.
// A plate is a physical object, so it is NEVER mirrored: number on the left, letters on the right in both languages
// (the root is dir="ltr"). Size default (44 h, vehicle header) = Arabic letters over the Latin ones + KSA strip;
// sm (28 h, tables / chips / lists) = one script, the UI language's (Arabic in AR, Latin in EN). Latin digits always.
// The Latin letters are derived (lib/domain/plate.js); pass `lettersLatin` only to override.
// Input = two DS Inputs (letters, number) in one Field with <Plate size="sm"> as a live preview (vehicle sheet).
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { latinOf, normalizeLetters } from '@/lib/domain/plate'

const LATIN = '[font-family:var(--font-inter),Inter,ui-sans-serif,system-ui,sans-serif]'
const ARABIC = '[font-family:var(--font-arabic)]'

export function Plate({ number, letters, lettersLatin, size = 'default', className, label, ...props }) {
  const locale = useLocale()
  const ar = normalizeLetters(letters) ?? String(letters ?? '')
  const en = lettersLatin ?? latinOf(letters)
  const sm = size === 'sm'
  const name = label ?? `${number ?? ''} ${locale === 'ar' ? ar : en}`.trim()
  return (
    <span
      dir="ltr"
      role="img"
      aria-label={name}
      data-slot="plate"
      data-size={size}
      className={cn(
        'inline-flex shrink-0 items-stretch overflow-hidden border-foreground bg-card align-middle text-foreground',
        sm ? 'h-7 rounded-[4px] border' : 'h-11 rounded-md border-[1.5px]',
        className,
      )}
      {...props}
    >
      <span aria-hidden className={cn('flex items-center justify-center', LATIN, sm ? 'px-1.5 text-sm leading-5 font-medium tracking-[0.5px]' : 'px-3 text-lg leading-7 font-semibold tracking-[1.5px]')}>
        {number}
      </span>
      <span aria-hidden className={cn('shrink-0 bg-foreground', sm ? 'w-px' : 'w-[1.5px]')} />
      <span aria-hidden className={cn('flex flex-col items-center justify-center whitespace-nowrap', sm ? 'px-1.5' : 'px-2.5')}>
        {sm ? (
          locale === 'ar' ? (
            <span className={cn(ARABIC, 'text-sm leading-6 font-medium')}>{ar}</span>
          ) : (
            <span className={cn(LATIN, 'text-sm leading-5 font-medium')}>{en}</span>
          )
        ) : (
          <>
            <span className={cn(ARABIC, 'text-base leading-7 font-medium')}>{ar}</span>
            <span className={cn(LATIN, 'text-xs leading-4 font-medium tracking-[1px]')}>{en}</span>
          </>
        )}
      </span>
      {!sm && (
        <>
          <span aria-hidden className="w-[1.5px] shrink-0 bg-foreground" />
          <span aria-hidden className="flex items-center justify-center bg-muted px-[3px]">
            <span className={cn(LATIN, '-rotate-90 text-xs leading-4 font-medium')}>KSA</span>
          </span>
        </>
      )}
    </span>
  )
}
