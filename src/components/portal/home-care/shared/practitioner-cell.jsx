// Practitioner avatar + cell (Dispatch «الممارسون اليوم», Practitioners table, Assign / Substitute rows, Visit detail).
// Avatar: DS Avatar with initials (first letter of first + last name, D-fix «تد» / "TD"), primary-soft. Cell: avatar +
// name (Label sm) + sub line (Caption muted: profession by default, gendered in Arabic). Server and client safe.
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'

const SIZE = { sm: 'size-8 text-xs', default: 'size-10 text-sm', lg: 'size-12 text-base' }

/** practitioner: pracSlim / pracCard ({ name, initials, sex, profession }). size sm 32 · default 40 · lg 48. */
export function PractitionerAvatar({ practitioner, size = 'default', className }) {
  const locale = useLocale()
  return (
    <Avatar className={cn(SIZE[size], className)} aria-hidden="true">
      <AvatarFallback className="bg-primary/10 font-medium text-primary">{pick(practitioner?.initials, locale)}</AvatarFallback>
    </Avatar>
  )
}

/** sub: node to replace the profession line (e.g. «2.8 كم · فاضية من 10:30»); trailing: node at the end (badge, menu). */
/** wrapName: the name wraps to two lines instead of truncating (narrow columns, Figma Dispatch EN 2037:5402). */
export function PractitionerCell({ practitioner, sub, trailing, size = 'default', wrapName = false, className }) {
  const locale = useLocale()
  const t = useTranslations('homeCare.profession')
  if (!practitioner) return null
  return (
    <div className={cn('flex min-w-0 items-center gap-3', className)}>
      <PractitionerAvatar practitioner={practitioner} size={size} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className={cn('type-label-sm text-foreground', wrapName ? 'line-clamp-2 break-words' : 'truncate max-sm:line-clamp-2 max-sm:whitespace-normal max-sm:break-words')}>{pick(practitioner.name, locale)}</span>
        <span className="truncate type-caption text-muted-foreground">{sub ?? (practitioner.profession ? t(practitioner.profession, { sex: practitioner.sex ?? 'm' }) : null)}</span>
      </div>
      {trailing}
    </div>
  )
}
