import { ModuleGate } from '@/components/portal/pages/module-gate'
import { ModuleLoadingView } from '@/components/portal/pages/module-page'
import { RoleSettingsNav } from '@/components/portal/pages/settings/section-gate'

// Settings «بيانات المنشأة» (C 2002:4): side nav card 248 at ≥1024, «القسم» Select below; the nav stays visible in the
// Loading and Error states (2029:9924 / 2029:10842). Always on (never hidden), the gate only hands over the role.
export default function Layout({ children, params }) {
  return (
    <div className="flex min-w-0 flex-col gap-6 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:items-start">
      <RoleSettingsNav className="lg:sticky lg:top-6" />
      <ModuleGate module="settings" params={params} fallback={<ModuleLoadingView />}>
        {children}
      </ModuleGate>
    </div>
  )
}
