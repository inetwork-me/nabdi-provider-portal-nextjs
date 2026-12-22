'use client'

import { VehiclesError } from '@/components/portal/home-care/vehicles/states'

// Vehicles tab error: page top + «ما قدرنا نجيب المركبات» + Try again.
export default function Error({ retry, reset }) {
  return <VehiclesError retry={retry ?? reset} />
}
