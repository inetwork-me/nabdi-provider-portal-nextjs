'use client'

// Generic multi-select (promoted in Wave 4 from the Wave 3 Add service «الفروع» picker; map §8 DS gap: the DS has no
// multi-select). Used by Services (branches) and Home care (practitioner areas, plan goals…). Built from DS parts:
// a Select-styled trigger (controlVariants + the Select chevrons) showing the joined value «العزيزية · النسيم», a Popover
// with Command search and one Checkbox row per branch. Keyboard: Enter/Space on the trigger opens it, arrows + Enter
// toggle a row (Command), Esc closes.
import * as React from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { controlVariants } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

/** options [{ value, label }]; value: [values]; labels { placeholder, search, empty }. */
export function MultiSelect({ id, options, value = [], onChange, labels, invalid, disabled, 'aria-labelledby': labelledBy, className }) {
  const [open, setOpen] = React.useState(false)
  const listId = React.useId()
  const selected = options.filter((o) => value.includes(o.value))
  const toggle = (v) => onChange?.(value.includes(v) ? value.filter((x) => x !== v) : options.map((o) => o.value).filter((x) => x === v || value.includes(x)))
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          aria-labelledby={labelledBy}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          data-placeholder={selected.length ? undefined : ''}
          className={cn(controlVariants({ size: 'default' }), 'group/select justify-between gap-2 text-start data-[placeholder]:text-muted-foreground data-[state=open]:border-ring', className)}
        >
          <span className="min-w-0 flex-1 truncate">{selected.length ? selected.map((o) => o.label).join(' · ') : labels.placeholder}</span>
          <span className="flex text-muted-foreground" aria-hidden="true">
            <Icon name={open ? 'arrow-up-2' : 'arrow-down-2'} />
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent id={listId} align="start" className="w-(--radix-popover-trigger-width) p-0">
        <Command>
          {options.length > 5 && <CommandInput placeholder={labels.search} />}
          <CommandList>
            <CommandEmpty>{labels.empty}</CommandEmpty>
            <CommandGroup>
              {options.map((o) => {
                const on = value.includes(o.value)
                return (
                  <CommandItem key={o.value} value={o.label} onSelect={() => toggle(o.value)} aria-selected={on} data-checked={on || undefined}>
                    <Checkbox checked={on} tabIndex={-1} aria-hidden="true" className="pointer-events-none" />
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}

/** Wave 3 name, kept for Services. */
export const BranchesMultiSelect = MultiSelect
