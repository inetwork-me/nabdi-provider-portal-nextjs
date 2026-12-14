// Booking channel badge (Check-ins cards, Detail status row; WAVE2_MAP §2.4–2.5): نبضي outline · أونلاين info-soft ·
// حضوري secondary. One key everywhere: 'nabdi' | 'online' | 'walkin' (commission.js CHANNELS).
// Copy: messages bookings.channel.<key>; the sub-line forms («عبر نبضي», «أونلاين», «حضوري») are bookings.channel.via.<key>.
// Works in server and client components.
import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import { CHANNEL_BADGE } from '@/lib/domain/bookings'

/** <ChannelBadge channel="nabdi" /> */
export function ChannelBadge({ channel, className }) {
  const t = useTranslations('bookings.channel')
  const tone = CHANNEL_BADGE[channel]
  if (!tone) return null
  return (
    <Badge variant={tone.variant} tone={tone.tone} data-channel={channel} className={className}>
      {t(channel)}
    </Badge>
  )
}
