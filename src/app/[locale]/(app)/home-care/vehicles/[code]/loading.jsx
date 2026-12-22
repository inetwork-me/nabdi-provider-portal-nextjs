import { PageStack } from '@/components/portal/pages/module-page'
import { RouteTop } from '@/components/portal/pages/route-top'
import { VehicleDetailSkeleton } from '@/components/portal/home-care/vehicles/states'

export default function Loading() {
  return (
    <PageStack>
      <RouteTop />
      <VehicleDetailSkeleton />
    </PageStack>
  )
}
