'use client'

import { ScheduleErrorView } from '@/components/portal/schedule/states/schedule-states'

// Schedule Error (2013:6372 / EN 2016:16535): the route's top (primary only, disabled) + the Error card.
export default function Error({ retry }) {
  return <ScheduleErrorView retry={retry} />
}
