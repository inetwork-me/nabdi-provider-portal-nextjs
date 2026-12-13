'use client'

import { Direction, Tooltip } from 'radix-ui'
import { Toaster } from '@/components/ui/sonner'

/**
 * App-wide client providers: Radix direction (menus, sliders, switches mirror in RTL),
 * one Tooltip provider, and the single Toaster used by notify.* (src/components/nabdi/notify.js).
 */
export function Providers({ dir, children }) {
  return (
    <Direction.Provider dir={dir}>
      <Tooltip.Provider delayDuration={300}>
        {children}
        <Toaster dir={dir} />
      </Tooltip.Provider>
    </Direction.Provider>
  )
}
