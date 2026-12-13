'use client'

import * as React from 'react'
import { Drawer as DrawerPrimitive } from 'vaul'
import { cn } from '@/lib/utils'

/**
 * Bottom Sheet (Figma 21:657) = vaul Drawer. Used below md (768) for menus, pickers and short forms.
 * Panel: bg-card rounded-t-3xl shadow-xl, grabber bg-muted-foreground/35, scrim bg-overlay, pb-8 for the home indicator.
 * Header start-aligned: Title + Body sm muted. Rows 48 px (DrawerRow). Footer: xl full-width buttons stacked, primary first.
 */
function Drawer(props) {
  return <DrawerPrimitive.Root data-slot="drawer" {...props} />
}

function DrawerTrigger(props) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" {...props} />
}

function DrawerPortal(props) {
  return <DrawerPrimitive.Portal data-slot="drawer-portal" {...props} />
}

function DrawerClose(props) {
  return <DrawerPrimitive.Close data-slot="drawer-close" {...props} />
}

function DrawerOverlay({ className, ...props }) {
  return (
    <DrawerPrimitive.Overlay
      data-slot="drawer-overlay"
      className={cn(
        'fixed inset-0 z-50 bg-overlay data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0',
        className,
      )}
      {...props}
    />
  )
}

function DrawerContent({ className, children, ...props }) {
  return (
    <DrawerPortal>
      <DrawerOverlay />
      <DrawerPrimitive.Content
        data-slot="drawer-content"
        className={cn(
          'group/drawer-content fixed z-50 flex h-auto flex-col bg-card text-card-foreground shadow-xl outline-none',
          'data-[vaul-drawer-direction=bottom]:inset-x-0 data-[vaul-drawer-direction=bottom]:bottom-0 data-[vaul-drawer-direction=bottom]:mt-24 data-[vaul-drawer-direction=bottom]:max-h-[90dvh] data-[vaul-drawer-direction=bottom]:rounded-t-3xl data-[vaul-drawer-direction=bottom]:pb-8',
          'data-[vaul-drawer-direction=top]:inset-x-0 data-[vaul-drawer-direction=top]:top-0 data-[vaul-drawer-direction=top]:mb-24 data-[vaul-drawer-direction=top]:max-h-[80dvh] data-[vaul-drawer-direction=top]:rounded-b-3xl',
          'data-[vaul-drawer-direction=right]:inset-y-0 data-[vaul-drawer-direction=right]:end-0 data-[vaul-drawer-direction=right]:w-3/4 data-[vaul-drawer-direction=right]:border-s data-[vaul-drawer-direction=right]:sm:max-w-sm',
          'data-[vaul-drawer-direction=left]:inset-y-0 data-[vaul-drawer-direction=left]:start-0 data-[vaul-drawer-direction=left]:w-3/4 data-[vaul-drawer-direction=left]:border-e data-[vaul-drawer-direction=left]:sm:max-w-sm',
          className,
        )}
        {...props}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-2 hidden h-1 w-9 shrink-0 rounded-full bg-muted-foreground/35 group-data-[vaul-drawer-direction=bottom]/drawer-content:block"
        />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPortal>
  )
}

function DrawerHeader({ className, ...props }) {
  return <div data-slot="drawer-header" className={cn('flex flex-col gap-1 px-4 pt-4 pb-2 text-start', className)} {...props} />
}

function DrawerFooter({ className, ...props }) {
  return <div data-slot="drawer-footer" className={cn('mt-auto flex flex-col gap-2 px-4 pt-3', className)} {...props} />
}

function DrawerTitle({ className, ...props }) {
  return <DrawerPrimitive.Title data-slot="drawer-title" className={cn('type-title text-foreground', className)} {...props} />
}

function DrawerDescription({ className, ...props }) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('type-body-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

/** A 48 px action row (Menu Item inside a Bottom Sheet). */
function DrawerRow({ className, destructive = false, ...props }) {
  return (
    <button
      type="button"
      data-slot="drawer-row"
      className={cn(
        'flex h-12 w-full items-center gap-3 rounded-md px-3 text-start type-body-sm outline-none transition-colors',
        "[&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'focus-visible:ring-[3px] focus-visible:ring-ring/50',
        destructive
          ? 'text-destructive hover:bg-destructive-soft'
          : 'text-foreground hover:bg-accent hover:text-accent-foreground [&_svg]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}

export {
  Drawer,
  DrawerPortal,
  DrawerOverlay,
  DrawerTrigger,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerFooter,
  DrawerTitle,
  DrawerDescription,
  DrawerRow,
}
