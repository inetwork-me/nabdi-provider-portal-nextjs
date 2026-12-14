'use client'

// Nabdi Dialog (DS 20:436). Sizes sm 400 · default 512 · lg 720. rounded-xl p-6 gap-5, bg-card, border, shadow-lg.
// Header: title (type-title) + description (Body sm muted); close X = Icon Button ghost sm with an aria-label.
// Footer: gap-2, end-aligned, primary visually RIGHTMOST in both languages.
// Write footer buttons in reading order [secondary, primary]; the footer reverses the row in RTL.
import * as React from 'react'
import { useLocale } from 'next-intl'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { primaryRightmost } from '@/lib/reading-order'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

const CLOSE = { ar: 'إغلاق', en: 'Close' }

function Dialog(props) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger(props) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal(props) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose(props) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

/** Scrim = the --overlay token (Supply frames draw foreground at 40%; the token is 50%, map §4.4). */
const overlayClass =
  'fixed inset-0 z-50 bg-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0'

function DialogOverlay({ className, ...props }) {
  return <DialogPrimitive.Overlay data-slot="dialog-overlay" className={cn(overlayClass, className)} {...props} />
}

const DIALOG_SIZES = {
  sm: 'max-w-[min(400px,calc(100%-2rem))]',
  // Bookings frames: Check in 424 (31:11085), the booking alerts 464 (Cancel / No-show / Remove service).
  xs: 'max-w-[min(424px,calc(100%-2rem))]',
  md: 'max-w-[min(464px,calc(100%-2rem))]',
  default: 'max-w-[min(512px,calc(100%-2rem))]',
  lg: 'max-w-[min(720px,calc(100%-2rem))]',
}

/** Box shared by Dialog and Alert Dialog. Centred with inset-0 + m-auto (no physical left/right). */
const dialogBoxClass =
  'fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-full flex-col gap-5 overflow-y-auto rounded-xl border border-border bg-card p-6 text-card-foreground shadow-lg outline-none duration-200 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95'

/** Icon Button ghost sm (32; 44 below md) with the close X and an aria-label. Used by Dialog and Sheet. */
const OverlayCloseButton = React.forwardRef(function OverlayCloseButton({ label, className, ...props }, ref) {
  const locale = useLocale()
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label ?? CLOSE[locale] ?? CLOSE.en}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-md text-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 max-lg:size-11',
        className,
      )}
      {...props}
    >
      <Icon name="x" size={16} />
    </button>
  )
})

function DialogContent({ className, children, size = 'default', showCloseButton = true, closeLabel, ...props }) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        data-size={size}
        className={cn(dialogBoxClass, DIALOG_SIZES[size] ?? DIALOG_SIZES.default, className)}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close asChild>
            <OverlayCloseButton label={closeLabel} className="absolute top-5 end-5 max-md:top-3.5 max-md:end-3.5" />
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

/** Title + description (gap 1.5); leaves room for the close X at the logical end. */
function DialogHeader({ className, ...props }) {
  return <div data-slot="dialog-header" className={cn('flex flex-col gap-1.5 pe-10 text-start', className)} {...props} />
}

/** Body: fields stacked with gap 4. */
function DialogBody({ className, ...props }) {
  return <div data-slot="dialog-body" className={cn('flex flex-col gap-4', className)} {...props} />
}

/**
 * Footer: children in reading order [secondary…, primary]. Buttons hug their content.
 * LTR → end-aligned (right), primary last = rightmost. RTL → the row is reversed and sits at the logical end
 * (left), so the primary is still visually rightmost (Supply Write-off dialog 40:4389).
 */
const footerClass = 'flex flex-wrap items-center justify-end gap-2'

function DialogFooter({ className, children, ...props }) {
  const locale = useLocale()
  return (
    <div data-slot="dialog-footer" className={cn(footerClass, className)} {...props}>
      {primaryRightmost(children, locale)}
    </div>
  )
}

function DialogTitle({ className, ...props }) {
  return <DialogPrimitive.Title data-slot="dialog-title" className={cn('type-title text-foreground', className)} {...props} />
}

function DialogDescription({ className, ...props }) {
  return (
    <DialogPrimitive.Description data-slot="dialog-description" className={cn('type-body-sm text-muted-foreground', className)} {...props} />
  )
}

export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
  OverlayCloseButton,
  overlayClass,
  dialogBoxClass,
  footerClass,
  DIALOG_SIZES,
}
