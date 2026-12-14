'use client'

// Print views (D16): opens the browser's print dialog once (save as PDF) and offers the button again; hidden on paper.
import * as React from 'react'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'

export function StatementPrintToolbar({ label }) {
  React.useEffect(() => {
    const id = setTimeout(() => window.print(), 400)
    return () => clearTimeout(id)
  }, [])
  return (
    <div className="mb-6 flex justify-end print:hidden">
      <Button variant="outline" onClick={() => window.print()}>
        <Icon name="printer" size={16} />
        {label}
      </Button>
    </div>
  )
}
