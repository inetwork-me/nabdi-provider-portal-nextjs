'use client'

import { FinanceError } from '@/components/portal/finance/states'

// Error state (2010:6749 / EN 2011:16735): the page top stays + Contact support · Try again (EN primary last).
export default function Error({ retry }) {
  return <FinanceError retry={retry} />
}
