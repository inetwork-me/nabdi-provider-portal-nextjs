import { redirect } from '@/i18n/navigation'

// Wave 0: only the design system exists. Wave 1 replaces this with the Dashboard home (route `/`).
export default async function Home({ params }) {
  const { locale } = await params
  redirect({ href: '/ds', locale })
}
