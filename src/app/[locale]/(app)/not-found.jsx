import { NotFoundView } from '@/components/portal/pages/not-found-view'

// notFound() anywhere under the portal shell (unknown visit / plan / booking / service id, field user opening another
// practitioner's visit, unknown portal URL via [...rest]) renders here, inside the shell, localised.
export default function NotFound() {
  return <NotFoundView />
}
