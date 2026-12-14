'use client'

import { ErrorWithIcon } from '@/components/portal/pages/states'

// Dashboard Error (59:6790 / EN 61:10529) under the greeting row.
export default function Error({ retry }) {
  return <ErrorWithIcon ns="dashboard" onRetry={() => retry?.()} />
}
