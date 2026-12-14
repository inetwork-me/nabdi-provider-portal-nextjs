import { redirect } from '@/i18n/navigation'

// /finance/settlements has no page of its own: the list is the /finance tab.
export default async function Page({ params }) {
  const { locale } = await params
  redirect({ href: '/finance', locale })
}
