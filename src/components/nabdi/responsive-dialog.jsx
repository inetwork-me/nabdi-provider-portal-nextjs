'use client'

// One overlay rule for every screen (DS W2 §5): at ≥768 (md) a Dialog or a side Sheet; below 768 the same content
// in a Bottom Sheet (Drawer, DS 21:657). Screens never branch themselves.
//
// <ResponsiveDialog kind="dialog" open onOpenChange>
//   <ResponsiveDialogTrigger asChild><Button …/></ResponsiveDialogTrigger>
//   <ResponsiveDialogContent size="default">   // root kind="dialog" | "sheet" (sheet: side end|start, size default|lg)
//     <ResponsiveDialogHeader><ResponsiveDialogTitle/><ResponsiveDialogDescription/></ResponsiveDialogHeader>
//     <ResponsiveDialogBody>…fields…</ResponsiveDialogBody>
//     <ResponsiveDialogFooter><Button variant="outline">Cancel</Button><Button>Save</Button></ResponsiveDialogFooter>
//   </ResponsiveDialogContent>
// </ResponsiveDialog>
//
// Footer children in reading order [secondary, primary]. Dialog: primary visually rightmost; Sheet: 2 equal widths;
// Bottom Sheet: stacked full-width xl (48) buttons, primary FIRST (on top).
// `mode="mobile" | "desktop"` forces one layout (showcase only); default "auto".
//
// ResponsiveMenu: DropdownMenu at ≥768, a Bottom Sheet list with 48 px rows below.
import * as React from 'react'
import { useIsDesktop } from '@/hooks/use-media-query'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

const Ctx = React.createContext({ desktop: true, kind: 'dialog' })
const useCtx = () => React.useContext(Ctx)

function useDesktop(mode) {
  const isDesktop = useIsDesktop()
  return mode === 'mobile' ? false : mode === 'desktop' ? true : isDesktop
}

/** Root. kind = "dialog" | "sheet" (desktop layout). */
function ResponsiveDialog({ mode = 'auto', kind = 'dialog', children, ...props }) {
  const desktop = useDesktop(mode)
  const value = React.useMemo(() => ({ desktop, kind }), [desktop, kind])
  const Root = !desktop ? Drawer : kind === 'sheet' ? Sheet : Dialog
  return (
    <Ctx.Provider value={value}>
      <Root {...props}>{children}</Root>
    </Ctx.Provider>
  )
}

function ResponsiveDialogTrigger(props) {
  const { desktop, kind } = useCtx()
  const T = !desktop ? DrawerTrigger : kind === 'sheet' ? SheetTrigger : DialogTrigger
  return <T {...props} />
}

function ResponsiveDialogClose(props) {
  const { desktop, kind } = useCtx()
  const C = !desktop ? DrawerClose : kind === 'sheet' ? SheetClose : DialogClose
  return <C {...props} />
}

function ResponsiveDialogContent({ size, side, className, children, ...props }) {
  const ctx = useCtx()
  const k = ctx.kind
  if (!ctx.desktop) {
    return (
      <DrawerContent className={cn('max-h-[90dvh] bg-card pb-8', className)} {...props}>
        {children}
      </DrawerContent>
    )
  }
  if (k === 'sheet') {
    return (
      <SheetContent side={side} size={size} className={className} {...props}>
        {children}
      </SheetContent>
    )
  }
  return (
    <DialogContent size={size} className={className} {...props}>
      {children}
    </DialogContent>
  )
}

function ResponsiveDialogHeader({ className, ...props }) {
  const { desktop, kind } = useCtx()
  if (!desktop) return <DrawerHeader className={cn('gap-1 px-4 pt-2 text-start', className)} {...props} />
  return kind === 'sheet' ? <SheetHeader className={className} {...props} /> : <DialogHeader className={className} {...props} />
}

function ResponsiveDialogTitle({ className, ...props }) {
  const { desktop, kind } = useCtx()
  if (!desktop) return <DrawerTitle className={cn('type-title text-foreground', className)} {...props} />
  return kind === 'sheet' ? <SheetTitle className={className} {...props} /> : <DialogTitle className={className} {...props} />
}

function ResponsiveDialogDescription({ className, ...props }) {
  const { desktop, kind } = useCtx()
  if (!desktop) return <DrawerDescription className={cn('type-body-sm text-muted-foreground', className)} {...props} />
  return kind === 'sheet' ? (
    <SheetDescription className={className} {...props} />
  ) : (
    <DialogDescription className={className} {...props} />
  )
}

function ResponsiveDialogBody({ className, ...props }) {
  const { desktop, kind } = useCtx()
  if (!desktop) return <div className={cn('flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-4 py-2', className)} {...props} />
  return kind === 'sheet' ? <SheetBody className={className} {...props} /> : <DialogBody className={className} {...props} />
}

/** Reading order [secondary, primary]. Bottom Sheet: stacked, primary first, xl (48) full width. */
function ResponsiveDialogFooter({ className, ...props }) {
  const { desktop, kind } = useCtx()
  if (!desktop) {
    return <DrawerFooter className={cn('flex-col-reverse gap-2 px-4 pt-4 *:h-12 *:w-full *:rounded-lg *:type-label', className)} {...props} />
  }
  return kind === 'sheet' ? <SheetFooter className={className} {...props} /> : <DialogFooter className={className} {...props} />
}

/** true when the wrapper currently renders the Bottom Sheet (e.g. to switch Field sizes to xl). */
function useResponsiveDialogIsMobile() {
  return !useCtx().desktop
}

/**
 * ResponsiveMenu: items = [{ key, label, icon, onSelect, variant: 'destructive', disabled, separatorBefore }]
 * trigger = the element (Icon Button with aria-label). title = Bottom Sheet title (and menu label if `showLabel`).
 */
function ResponsiveMenu({ trigger, title, items = [], align = 'end', showLabel = false, mode = 'auto', contentClassName }) {
  const desktop = useDesktop(mode)
  const [open, setOpen] = React.useState(false)
  if (desktop) {
    return (
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
        <DropdownMenuContent align={align} className={contentClassName}>
          {showLabel && title && <DropdownMenuLabel>{title}</DropdownMenuLabel>}
          {items.map((it, i) => (
            <React.Fragment key={it.key ?? i}>
              {it.separatorBefore && <DropdownMenuSeparator />}
              <DropdownMenuItem variant={it.variant} disabled={it.disabled} onSelect={it.onSelect} data-tour={it.dataTour ?? it.tour} data-tour-fallback={it.tourFallback}>
                {it.icon && <Icon name={it.icon} size={16} />}
                {it.label}
              </DropdownMenuItem>
            </React.Fragment>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="bg-card pb-8">
        <DrawerHeader className="px-4 pt-2 text-start">
          <DrawerTitle className={cn('type-title text-foreground', !title && 'sr-only')}>{title}</DrawerTitle>
        </DrawerHeader>
        <div role="menu" className="flex flex-col px-2">
          {items.map((it, i) => (
            <React.Fragment key={it.key ?? i}>
              {it.separatorBefore && <div role="separator" className="my-1 h-px bg-border" />}
              <button
                type="button"
                role="menuitem"
                data-tour={it.dataTour ?? it.tour}
                data-tour-fallback={it.tourFallback}
                disabled={it.disabled}
                onClick={() => {
                  setOpen(false)
                  it.onSelect?.()
                }}
                className={cn(
                  'flex h-12 items-center gap-3 rounded-md px-3 text-start type-body text-foreground outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50',
                  it.variant === 'destructive' && 'text-destructive hover:bg-destructive-soft',
                )}
              >
                {it.icon && <Icon name={it.icon} size={20} className={it.variant === 'destructive' ? 'text-destructive' : 'text-muted-foreground'} />}
                {it.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  ResponsiveDialogTrigger,
  ResponsiveMenu,
  useResponsiveDialogIsMobile,
}
