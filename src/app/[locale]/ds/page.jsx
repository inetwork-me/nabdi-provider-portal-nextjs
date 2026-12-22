import { setRequestLocale, getTranslations } from 'next-intl/server'
import { ShowcaseA } from '@/components/ds-showcase/a-actions-forms'
import { ShowcaseB } from '@/components/ds-showcase/b-data-feedback'
import { ShowcaseC } from '@/components/ds-showcase/c-overlays-shell'
import { ShowcaseD } from '@/components/ds-showcase/d-booking'
import { ShowcaseE } from '@/components/ds-showcase/e-portal-shell'
import { ShowcaseF } from '@/components/ds-showcase/f-compositions'
import { ShowcaseG } from '@/components/ds-showcase/g-v11'
import { ShowcaseH } from '@/components/ds-showcase/h-v12'

export async function generateMetadata({ params }) {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: 'ds' })
  return { title: t('title') }
}

export default async function DsPage({ params }) {
  const { locale } = await params
  setRequestLocale(locale)
  const t = await getTranslations('ds')
  return (
    <main className="mx-auto flex max-w-[1280px] flex-col p-6 md:p-8">
      <header className="mb-10 flex flex-col gap-2">
        <h1 className="type-h2 text-foreground">{t('title')}</h1>
        <p className="type-body text-muted-foreground">{t('description')}</p>
      </header>
      <ShowcaseA />
      <ShowcaseB />
      <ShowcaseC />
      <ShowcaseD />
      <ShowcaseE />
      <ShowcaseF />
      <ShowcaseG />
      <ShowcaseH />
    </main>
  )
}
