'use client'

import { VehicleDetailError } from '@/components/portal/home-care/vehicles/states'

// Vehicle page error: page top + «ما قدرنا نجيب المركبة» + Try again.
export default function Error({ retry, reset }) {
  return <VehicleDetailError retry={retry ?? reset} />
}
