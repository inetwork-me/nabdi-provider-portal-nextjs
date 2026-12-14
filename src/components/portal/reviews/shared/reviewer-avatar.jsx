// Reviewer avatar (D21): DS Avatar with initials («سش» / "SS"); an anonymous Nabdi user gets the `profile-circle` icon.
// reviewer = clientReview(...).reviewer ({ name, initials, anonymous }). Server and client safe.
import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Icon } from '@/components/icons'
import { pick } from '@/lib/format'

export function ReviewerAvatar({ reviewer, size = 'size-10', className }) {
  const locale = useLocale()
  return (
    <Avatar className={cn(size, className)}>
      <AvatarFallback className="bg-primary-soft text-primary">
        {reviewer?.anonymous || !reviewer?.initials ? <Icon name="profile-circle" size={20} aria-hidden="true" /> : pick(reviewer.initials, locale)}
      </AvatarFallback>
    </Avatar>
  )
}
