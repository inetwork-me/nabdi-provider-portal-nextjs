import { cn } from '@/lib/utils'

/** Kbd (Figma 8:197): h-[18px] px-1 rounded-sm bg-muted border, Label xs muted. Always LTR ("⌘K"). */
function Kbd({ className, ...props }) {
  return (
    <kbd
      data-slot="kbd"
      dir="ltr"
      className={cn(
        'pointer-events-none inline-flex h-[18px] w-fit min-w-[18px] items-center justify-center gap-0.5 rounded-sm border border-border bg-muted px-1 font-sans type-label-xs leading-none text-muted-foreground select-none',
        "[&_svg:not([class*='size-'])]:size-3",
        className,
      )}
      {...props}
    />
  )
}

function KbdGroup({ className, ...props }) {
  return <kbd data-slot="kbd-group" dir="ltr" className={cn('inline-flex items-center gap-1', className)} {...props} />
}

export { Kbd, KbdGroup }
