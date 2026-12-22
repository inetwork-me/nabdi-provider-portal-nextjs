import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VehiclesSkeleton } from '@/components/portal/home-care/vehicles/states'

// Vehicles tab loading: the page top stays, the stats / filters / table take skeletons.
export default function Loading() {
  return (
    <PageStack>
      <RouteTop />
      <VehiclesSkeleton />
    </PageStack>
  )
}
