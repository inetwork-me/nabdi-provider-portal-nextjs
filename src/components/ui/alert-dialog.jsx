'use client'

// Nabdi Alert Dialog (DS 20:537): Tone Default / Destructive. No close X; Esc and scrim clicks don't dismiss
// (Radix AlertDialog behaviour, Esc blocked below). Same box, header and footer as Dialog.
// Footer: reading order [Cancel, Action]; primary visually rightmost in both languages.
import * as React from 'react'
import { AlertDialog as AlertDialogPrimitive } from 'radix-ui'
import { useLocale } from 'next-intl'
import { primaryRightmost } from '@/lib/reading-order'
import { cn } from '@/lib/utils'
import { buttonVariants } from '@/components/ui/button'
import { overlayClass, dialogBoxClass, footerClass, DIALOG_SIZES } from '@/components/ui/dialog'

function AlertDialog(props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger(props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogPortal(props) {
  return <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
}

function AlertDialogOverlay({ className, ...props }) {
  return <AlertDialogPrimitive.Overlay data-slot="alert-dialog-overlay" className={cn(overlayClass, className)} {...props} />
}

/** tone="destructive" is passed down through context to AlertDialogAction. */
const ToneContext = React.createContext('default')

function AlertDialogContent({ className, size = 'sm', tone = 'default', onEscapeKeyDown, ...props }) {
  return (
    <ToneContext.Provider value={tone}>
      <AlertDialogPortal>
        <AlertDialogOverlay />
        <AlertDialogPrimitive.Content
          data-slot="alert-dialog-content"
          data-size={size}
          data-tone={tone}
          className={cn(dialogBoxClass, DIALOG_SIZES[size] ?? DIALOG_SIZES.sm, className)}
          onEscapeKeyDown={(e) => {
            // Alert Dialog is the one overlay Esc doesn't close: the user must choose.
            e.preventDefault()
            onEscapeKeyDown?.(e)
          }}
          {...props}
        />
      </AlertDialogPortal>
    </ToneContext.Provider>
  )
}

function AlertDialogHeader({ className, ...props }) {
  return <div data-slot="alert-dialog-header" className={cn('flex flex-col gap-1.5 text-start', className)} {...props} />
}

function AlertDialogFooter({ className, children, ...props }) {
  const locale = useLocale()
  return (
    <div data-slot="alert-dialog-footer" className={cn(footerClass, className)} {...props}>
      {primaryRightmost(children, locale)}
    </div>
  )
}

function AlertDialogTitle({ className, ...props }) {
  return <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={cn('type-title text-foreground', className)} {...props} />
}

function AlertDialogDescription({ className, ...props }) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn('type-body-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

/** Primary. Destructive tone → Button variant destructive. */
function AlertDialogAction({ className, variant, size = 'default', ...props }) {
  const tone = React.useContext(ToneContext)
  return (
    <AlertDialogPrimitive.Action
      data-slot="alert-dialog-action"
      className={cn(buttonVariants({ variant: variant ?? (tone === 'destructive' ? 'destructive' : 'default'), size }), className)}
      {...props}
    />
  )
}

/** Secondary: Outline (never ghost for text buttons). */
function AlertDialogCancel({ className, variant = 'outline', size = 'default', ...props }) {
  return (
    <AlertDialogPrimitive.Cancel
      data-slot="alert-dialog-cancel"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
