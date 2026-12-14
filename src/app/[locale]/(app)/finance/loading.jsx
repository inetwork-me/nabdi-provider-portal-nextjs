import { FinanceLoading } from '@/components/portal/finance/states'

// Finance routes without their own loading.jsx: the route's page top + a skeleton in the real layout (Settlements,
// Settlement detail, Statements; other tabs the module skeleton).
export default function Loading() {
  return <FinanceLoading />
}
