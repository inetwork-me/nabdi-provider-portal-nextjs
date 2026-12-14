'use client'

import { HomeCareError } from '@/components/portal/home-care/states/route-states'

// Error state (2034:5342 / EN 2037:16673): the page top stays (Auto-assign disabled) + Try again · Contact support.
export default function Error({ retry }) {
  return <HomeCareError retry={retry} />
}
