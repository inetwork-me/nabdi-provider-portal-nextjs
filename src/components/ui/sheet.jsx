'use client'

// Nabdi Sheet (DS 21:482): logical sides. side="end" (default) = right in LTR, left in RTL; "start" the opposite.
// Panel: full height, bg-card, shadow-lg, border on the INNER edge only. Widths: default 400, size="lg" 480
// (assistant Math sheet). Header pinned (title + description + close X), body scrolls, footer pinned with
// two equal-width buttons in reading order [secondary, primary] → primary visually rightmost in both languages.
import * as React from 'react'
import { Dialog as SheetPrimitive } from 'radix-ui'
import { useLocale } from 'next-intl'
import { primaryRightmost } from '@/lib/reading-order'
import { cn } from '@/lib/utils'
import { OverlayCloseButton, overlayClass, footerClass } from '@/components/ui/dialog'

function Sheet(props) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger(props) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal(props) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({ className, ...props }) {
  return <SheetPrimitive.Overlay data-slot="sheet-overlay" className={cn(overlayClass, className)} {...props} />
}

const SIDES = {
  end: 'inset-y-0 end-0 border-s data-[state=open]:slide-in-from-end data-[state=closed]:slide-out-to-end',
  start: 'inset-y-0 start-0 border-e data-[state=open]:slide-in-from-start data-[state=closed]:slide-out-to-start',
}
const WIDTHS = { default: 'w-[min(400px,100%)]', lg: 'w-[min(480px,100%)]' }

function SheetContent({ className, children, side = 'end', size = 'default', showCloseButton = true, closeLabel, ...props }) {
  // Accept the shadcn physical names too, mapped to logical sides.
  const s = side === 'right' ? 'end' : side === 'left' ? 'start' : side
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        data-side={s}
        className={cn(
          'fixed z-50 flex h-full flex-col border-border bg-card text-card-foreground shadow-lg outline-none data-[state=closed]:animate-out data-[state=closed]:duration-300 data-[state=open]:animate-in data-[state=open]:duration-300',
          SIDES[s] ?? SIDES.end,
          WIDTHS[size] ?? WIDTHS.default,
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close asChild>
            <OverlayCloseButton label={closeLabel} className="absolute top-5 end-5 max-md:top-3.5 max-md:end-3.5" />
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Content>
    </SheetPortal>
  )
}

function SheetHeader({ className, ...props }) {
  return <div data-slot="sheet-header" className={cn('flex shrink-0 flex-col gap-1.5 p-6 pb-0 pe-14 text-start', className)} {...props} />
}

/** Scrolling body between the pinned header and footer (gap 6 between fields as in Figma's p-6 gap-6 panel). */
function SheetBody({ className, ...props }) {
  return <div data-slot="sheet-body" className={cn('flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6', className)} {...props} />
}

/** Pinned footer: buttons stretch to equal widths (flex-1). Reading order [secondary, primary]. */
function SheetFooter({ className, children, ...props }) {
  const locale = useLocale()
  return (
    <div data-slot="sheet-footer" className={cn(footerClass, 'shrink-0 flex-nowrap p-6 pt-0 *:flex-1', className)} {...props}>
      {primaryRightmost(children, locale)}
    </div>
  )
}

function SheetTitle({ className, ...props }) {
  return <SheetPrimitive.Title data-slot="sheet-title" className={cn('type-title text-foreground', className)} {...props} />
}

function SheetDescription({ className, ...props }) {
  return (
    <SheetPrimitive.Description data-slot="sheet-description" className={cn('type-body-sm text-muted-foreground', className)} {...props} />
  )
}

export { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger }
