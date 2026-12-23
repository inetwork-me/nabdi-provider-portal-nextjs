'use client'

// v1.3 §9.4 «جرّب رد المريض» / "Try the patient's reply": demo-only stand-in for the patient's answer (the Nabdi app
// screen and the nabdi.sa/r/… page belong to the app chat). Same look as the other demo tools (dashed Card,
// data-dev-only, Outline buttons, pay-view.jsx). Renders nothing when isDemo() is false (production `next start`).
// One button per suggested time (pick i), decline, let it expire (runs the expiry job stamped at the deadline; the demo
// clock never moves). POST /api/actions/patient/answer-offer → router.refresh() → onAnswered(json); the booking / visit
// page shows its own toast from json.toast ('accepted' | 'declined' | 'expired'). Errors toast here.
//   <OfferDemoControls offerId="TO-0001" times={[{ label: 'الاثنين 5 رجب · 4:30 م' }, …]} sex="m" onAnswered={(json) => …} />
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { isDemo } from '@/lib/demo'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { notify } from '@/components/nabdi/notify'

const URL = '/api/actions/patient/answer-offer'

export function OfferDemoControls({ offerId, times = [], sex = 'm', onAnswered, className }) {
  if (!isDemo() || !offerId) return null
  return <Controls offerId={offerId} times={times} sex={sex} onAnswered={onAnswered} className={className} />
}

function Controls({ offerId, times, sex, onAnswered, className }) {
  const t = useTranslations('common.offerDemo')
  const tc = useTranslations('common.errors')
  const router = useRouter()
  const [pending, setPending] = React.useState(null)

  const answer = async (value) => {
    setPending(String(value))
    try {
      const json = await postAction(URL, { offerId, answer: value })
      router.refresh()
      onAnswered?.(json)
    } catch (e) {
      const code = e.code
      notify.error(t.has(`errors.${code}`) ? t(`errors.${code}`) : tc.has(code) ? tc(code) : tc('server'))
      router.refresh()
    } finally {
      setPending(null)
    }
  }

  const busy = pending !== null
  return (
    <Card className={['gap-3 border-dashed shadow-none', className].filter(Boolean).join(' ')} data-dev-only="true" data-tour="offer-demo" role="group" aria-label={t('title')}>
      <div className="flex flex-col gap-1">
        <h2 className="type-label-sm text-muted-foreground">{t('title')}</h2>
        <p className="type-caption text-muted-foreground">{t('body', { sex })}</p>
      </div>
      <div className="flex flex-col gap-2">
        {times.map((time, i) => (
          <Button key={i} variant="outline" size="sm" className="justify-start" onClick={() => answer(i)} disabled={busy} loading={pending === String(i)} data-tour={i === 0 ? 'offer-demo-pick-0' : `offer-demo-pick-${i}`}>
            <Icon name="tick-circle" />
            <span className="min-w-0 truncate">{t('pick', { sex, time: time.label })}</span>
          </Button>
        ))}
        <Button variant="outline" size="sm" className="justify-start" onClick={() => answer('decline')} disabled={busy} loading={pending === 'decline'} data-tour="offer-demo-decline">
          <Icon name="close-circle" />
          {t('decline', { sex })}
        </Button>
        <Button variant="outline" size="sm" className="justify-start" onClick={() => answer('expire')} disabled={busy} loading={pending === 'expire'} data-tour="offer-demo-expire">
          <Icon name="timer-1" />
          {t('expire')}
        </Button>
      </div>
    </Card>
  )
}
