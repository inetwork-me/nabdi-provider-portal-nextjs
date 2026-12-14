import { connection } from 'next/server'
import { getSession } from '@/lib/server/session'
import { nowFor } from '@/lib/server/clock'
import { can } from '@/lib/domain/roles'
import { riyadhDate } from '@/lib/domain/settlement'
import { ModuleGate } from '@/components/portal/pages/module-gate'
import { StatementDialogProvider } from '@/components/portal/finance/top'
import { FinanceLoading } from '@/components/portal/finance/states'

// finance: hidden for this branch or role → straight to the Dashboard (no "module off" state is drawn in Figma).
// The Statement dialog (builder A) is mounted once here, so «حمّل كشف» opens it on every finance tab
// (useStatementDialog from components/portal/finance/top). Session read inside ModuleGate's Suspense (cacheComponents).
export default function Layout({ children, params }) {
  return (
    <ModuleGate module="finance" params={params} fallback={<FinanceLoading />}>
      <StatementMount>{children}</StatementMount>
    </ModuleGate>
  )
}

async function StatementMount({ children }) {
  await connection()
  const s = await getSession()
  return (
    <StatementDialogProvider
      today={riyadhDate(nowFor(s.settings))}
      branches={(s.branches ?? []).map((b) => ({ id: b.id, name: b.name }))}
      canDownload={can(s.role, 'reports')}
    >
      {children}
    </StatementDialogProvider>
  )
}
