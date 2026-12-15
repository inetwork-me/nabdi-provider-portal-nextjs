'use client'

// Responsive Select: the DS Select (10:125 + Select Content 17:446) from 768 up; below 768 the same trigger opens a
// Bottom Sheet (21:657) with 48 px rows and the check at the end (rule: below md every menu becomes a Bottom Sheet).
// Screens use this instead of branching. Options: [{ value, label, disabled }].
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { useIsDesktop } from '@/hooks/use-media-query'
import { controlVariants } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerRow, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'

export function ResponsiveSelect({
  value,
  defaultValue,
  onValueChange,
  options = [],
  placeholder,
  title,
  size = 'default',
  disabled,
  invalid,
  id,
  className,
  'aria-label': ariaLabel,
}) {
  const desktop = useIsDesktop()
  const [inner, setInner] = React.useState(defaultValue)
  const [open, setOpen] = React.useState(false)
  const current = value !== undefined ? value : inner
  const change = (v) => {
    if (value === undefined) setInner(v)
    onValueChange?.(v)
  }

  if (desktop) {
    return (
      <Select value={current} onValueChange={change} disabled={disabled}>
        <SelectTrigger id={id} size={size} aria-invalid={invalid || undefined} aria-label={ariaLabel} className={className}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  const selected = options.find((o) => o.value === current)
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-haspopup="dialog"
          aria-label={ariaLabel}
          data-invalid={invalid || undefined}
          data-placeholder={selected ? undefined : ''}
          className={cn(
            controlVariants({ size }),
            'justify-between text-start data-[invalid=true]:border-destructive data-[invalid=true]:ring-[3px] data-[invalid=true]:ring-destructive/25',
            !selected && 'text-muted-foreground',
            className,
          )}
        >
          <span className="truncate">{selected ? selected.label : placeholder}</span>
          <Icon name="arrow-down-2" className="text-muted-foreground" />
        </button>
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title ?? ariaLabel ?? placeholder}</DrawerTitle>
          <DrawerDescription className="sr-only">{title ?? ariaLabel ?? placeholder}</DrawerDescription>
        </DrawerHeader>
        <div role="listbox" aria-label={title ?? ariaLabel ?? placeholder} className="flex max-h-[60dvh] flex-col overflow-y-auto px-4 pb-8">
          {options.map((o) => {
            const on = o.value === current
            return (
              <DrawerRow
                key={o.value}
                role="option"
                aria-selected={on}
                disabled={o.disabled}
                onClick={() => {
                  change(o.value)
                  setOpen(false)
                }}
                className={cn('justify-between disabled:opacity-50', on && 'bg-accent text-accent-foreground')}
              >
                <span className="truncate">{o.label}</span>
                {on && <Icon name="check" className="text-primary" />}
              </DrawerRow>
            )
          })}
        </div>
      </DrawerContent>
    </Drawer>
  )
}
