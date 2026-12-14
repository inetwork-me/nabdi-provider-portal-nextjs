import { ModuleGate } from '@/components/portal/pages/module-gate'
import { ModuleLoadingView } from '@/components/portal/pages/module-page'

// notifications: hidden for this branch or role → straight to the Dashboard (no "module off" state is drawn in Figma).
export default function Layout({ children, params }) {
  return (
    <ModuleGate module="notifications" params={params} fallback={<ModuleLoadingView />}>
      {children}
    </ModuleGate>
  )
}
