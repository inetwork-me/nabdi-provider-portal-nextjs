import { redirect } from '@/i18n/navigation'

// /bookings/cases has no page of its own: the list is the /bookings tab.
export default async function Page({ params }) {
  const { locale } = await params
  redirect({ href: '/bookings', locale })
}
