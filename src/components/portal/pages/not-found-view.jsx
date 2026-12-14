'use client'

// Not found inside the shell (Wave 4 review S8): unknown / out-of-scope ids (Visit, Care plan, Booking, Service…) and
// unknown portal URLs. DS Empty in a state card, crumbs «الرئيسية › الصفحة مو موجودة», one primary «ارجع للرئيسية».
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { PageCrumbs } from '@/components/portal/app-shell/page-crumbs'

export function NotFoundView() {
  const t = useTranslations('common')
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <PageCrumbs items={[{ label: t('home'), href: '/' }, { label: t('notFound.crumb') }]} />
      <Card className="items-center justify-center py-10 md:py-12">
        <Empty
          role="status"
          icon="search-status"
          title={t('notFound.title')}
          description={t('notFound.body')}
          action={
            <Button asChild>
              <Link href="/">
                <Icon name="home-2" size={16} />
                {t('notFound.action')}
              </Link>
            </Button>
          }
        />
      </Card>
    </div>
  )
}
