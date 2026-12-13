'use client'

import * as React from 'react'
import { Avatar as AvatarPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

/**
 * Avatar (Figma 14:42), Type Initials: rounded-full bg-primary-soft text-primary.
 * size: xs 24 · sm 32 · default 40 · lg 56 · xl 80.
 * <Avatar size="sm"><AvatarImage src=… /><AvatarFallback>RO</AvatarFallback></Avatar>  or  <Avatar size="sm" initials="رع" />
 */
const SIZE = {
  xs: 'size-6',
  sm: 'size-8',
  default: 'size-10',
  lg: 'size-14',
  xl: 'size-20',
}
const TEXT = {
  xs: 'type-label-xs',
  sm: 'type-label-xs',
  default: 'type-label-sm',
  lg: 'type-h4',
  xl: 'type-h2',
}
const SizeCtx = React.createContext('default')

function Avatar({ className, size = 'default', initials, children, ...props }) {
  return (
    <SizeCtx.Provider value={size}>
      <AvatarPrimitive.Root
        data-slot="avatar"
        data-size={size}
        className={cn('relative flex shrink-0 overflow-hidden rounded-full select-none', SIZE[size], className)}
        {...props}
      >
        {children ?? <AvatarFallback>{initials}</AvatarFallback>}
      </AvatarPrimitive.Root>
    </SizeCtx.Provider>
  )
}

function AvatarImage({ className, ...props }) {
  return <AvatarPrimitive.Image data-slot="avatar-image" className={cn('aspect-square size-full object-cover', className)} {...props} />
}

function AvatarFallback({ className, ...props }) {
  const size = React.useContext(SizeCtx)
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn('flex size-full items-center justify-center rounded-full bg-primary-soft text-primary', TEXT[size], className)}
      {...props}
    />
  )
}

function AvatarGroup({ className, ...props }) {
  return (
    <div
      data-slot="avatar-group"
      className={cn('flex -space-x-2 rtl:space-x-reverse *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-card', className)}
      {...props}
    />
  )
}

export { Avatar, AvatarImage, AvatarFallback, AvatarGroup }
