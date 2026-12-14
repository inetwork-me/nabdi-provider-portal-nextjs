import { SettingsSectionPage } from '@/components/portal/pages/settings/settings-section-page'
import { SectionGate } from '@/components/portal/pages/settings/section-gate'

export default function Page({ params }) {
  return (
    <SectionGate section="users" params={params}>
      <SettingsSectionPage section="permissions" />
    </SectionGate>
  )
}
