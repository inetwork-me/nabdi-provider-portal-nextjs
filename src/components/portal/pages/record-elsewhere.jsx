'use client'

// A record outside the working branch (src/lib/server/record-scope.js). switchTo set → open that branch (the branch
// switcher's own action) and say so in a toast; the page then renders the record. switchTo null → «ما عندك صلاحية»
// (same state card as NotFoundView) instead of «ما لقينا هالصفحة».
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { Link, useRouter } from '@/i18n/navigation'
import { postAction } from '@/lib/client/api'
import { recentManualSwitch } from '@/lib/client/branch-intent'
import { pick } from '@/lib/format'
import { notify } from '@/components/nabdi/notify'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'

export function RecordElsewhere({ switchTo = null, branchName = null }) {
  const t = useTranslations('common')
  const locale = useLocale()
  const router = useRouter()
  const [failed, setFailed] = React.useState(false)
  const started = React.useRef(false)
  const name = pick(branchName, locale)
  // The user just picked another branch here: the shell is opening the list; don't switch back.
  const [leaving] = React.useState(() => Boolean(switchTo) && recentManualSwitch())

  React.useEffect(() => {
    if (!switchTo || leaving || started.current) return
    started.current = true
    postAction('/api/actions/shell/branch', { branchId: switchTo })
      .then(() => {
        notify.info(t('elsewhere.switched', { branch: name }))
        router.refresh()
      })
      .catch(() => setFailed(true))
  }, [switchTo, leaving, name, t, router])

  const opening = switchTo && !failed
  if (leaving) return null
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageCrumbs items={[{ label: t('home'), href: '/' }, { label: opening ? name : t('elsewhere.crumb') }]} />
      <Card className="items-center justify-center py-10 md:py-12">
        {opening ? (
          <Empty role="status" icon="hospital" title={t('elsewhere.opening', { branch: name })} description={t('elsewhere.openingBody')} />
        ) : (
          <Empty
            role="status"
            icon="lock"
            title={t('elsewhere.title')}
            description={t('elsewhere.body')}
            action={
              <Button asChild>
                <Link href="/">
                  <Icon name="home-2" size={16} />
                  {t('notFound.action')}
                </Link>
              </Button>
            }
          />
        )}
      </Card>
    </div>
  )
}
