'use client'

import { ModuleErrorView } from '@/components/portal/pages/module-page'

export default function Error({ retry }) {
  return <ModuleErrorView retry={retry} />
}
