'use client'

// Multi-select (DS 133:598) + Multi-select Content (DS 133:599).
// Trigger (Select look: card bg, `input` border, radius-md, Shadow/xs; default 36 · xl 48): the labels joined « · »;
// when they don't fit, the first two + Badge Secondary Soft «+n» before the chevron (measured with a ResizeObserver).
// States: Placeholder · One · Many · Overflow · Open (ring + arrow-up-2) · Disabled 50 % · Invalid (destructive border).
// ≥ 768: Popover (w = trigger) + Command: search row always, checkbox rows, footer «2 مختارة» + Outline sm
// «امسح الاختيار»; each tick applies at once. < 768: Bottom Sheet with a draft: title, search 48, rows 48 with
// separators, footer stacked xl «اعتمد (2)» (commits) then Outline «امسح الاختيار» (clears the draft).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { useIsDesktop } from '@/hooks/use-media-query'
import { controlVariants } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer'

export const JOIN = ' · '

/**
 * What the trigger shows. labels = selected labels in option order; fits = the full joined text fits the trigger.
 * → { text, more }: all joined when it fits (more 0); else the first two joined + more = the rest (only if > 0).
 */
export function splitOverflow(labels, fits) {
  if (fits || labels.length <= 2) return { text: labels.join(JOIN), more: 0 }
  return { text: labels.slice(0, 2).join(JOIN), more: labels.length - 2 }
}

/** Toggle v keeping the options' order. */
export function toggleValue(value, v, options) {
  const on = value.includes(v)
  return options.map((o) => o.value).filter((x) => (x === v ? !on : value.includes(x)))
}

const fill = (s, n) => (typeof s === 'function' ? s(n) : String(s).replace('{n}', n))

function useLabels(labels) {
  const t = useTranslations('common.multiSelect')
  return {
    placeholder: labels?.placeholder ?? t('placeholder'),
    search: labels?.search ?? t('search'),
    empty: labels?.empty ?? t('empty'),
    title: labels?.title ?? labels?.placeholder ?? t('placeholder'),
    selected: (n) => (labels?.selected != null ? fill(labels.selected, n) : t('selected', { n })),
    clear: labels?.clear ?? t('clear'),
    apply: (n) => (labels?.apply != null ? fill(labels.apply, n) : t('apply', { n })),
  }
}

/** Trigger content: measures whether the joined labels fit; otherwise first two + «+n». */
function TriggerValue({ labels, placeholder }) {
  const boxRef = React.useRef(null)
  const measureRef = React.useRef(null)
  const [fits, setFits] = React.useState(true)
  const full = labels.join(JOIN)
  React.useLayoutEffect(() => {
    const box = boxRef.current
    const m = measureRef.current
    if (!box || !m || typeof ResizeObserver === 'undefined') return
    const check = () => setFits(m.scrollWidth <= box.clientWidth + 0.5)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(box)
    return () => ro.disconnect()
  }, [full])
  const { text, more } = splitOverflow(labels, fits)
  return (
    <span ref={boxRef} className="relative flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
      <span ref={measureRef} aria-hidden="true" className="invisible absolute start-0 top-0 whitespace-nowrap">
        {full}
      </span>
      <span className="min-w-0 truncate">{labels.length ? text : placeholder}</span>
      {more > 0 && (
        <Badge variant="secondary" tone="soft" className="shrink-0 tabular-nums">
          <bdi dir="ltr">+{more}</bdi>
        </Badge>
      )}
    </span>
  )
}

function Rows({ options, value, onToggle, sheet }) {
  return (
    <CommandGroup className={sheet ? 'p-0' : undefined}>
      {options.map((o) => {
        const on = value.includes(o.value)
        return (
          <CommandItem
            key={o.value}
            value={o.label}
            disabled={o.disabled}
            onSelect={() => onToggle(o.value)}
            aria-selected={on}
            data-checked={on || undefined}
            className={cn(sheet && 'h-12 rounded-none border-b border-border px-1 type-body data-[selected=true]:rounded-sm')}
          >
            <Checkbox checked={on} tabIndex={-1} aria-hidden="true" className={cn('pointer-events-none', sheet && 'size-5')} />
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
          </CommandItem>
        )
      })}
    </CommandGroup>
  )
}

/**
 * Props: { id, options [{ value, label, disabled }], value [values], onChange(values), labels { placeholder, search,
 *          empty, title, selected (n → text | '{n} …'), clear, apply (n → text | '… ({n})') } (all optional, defaults
 *          from common.multiSelect), size 'default' | 'xl' (default: xl below 768), invalid, disabled, searchable
 *          (true), 'aria-labelledby', 'aria-label', 'aria-describedby', className }
 */
export function MultiSelect({
  id,
  options = [],
  value = [],
  onChange,
  labels: labelsProp,
  size,
  invalid,
  disabled,
  searchable = true,
  'aria-labelledby': labelledBy,
  'aria-label': ariaLabel,
  'aria-describedby': describedBy,
  className,
}) {
  const desktop = useIsDesktop()
  const L = useLabels(labelsProp)
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState(value)
  const listId = React.useId()
  const sz = size ?? (desktop ? 'default' : 'xl')
  const selectedLabels = options.filter((o) => value.includes(o.value)).map((o) => o.label)

  const trigger = (
    <button
      id={id}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-controls={listId}
      aria-haspopup={desktop ? 'listbox' : 'dialog'}
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      disabled={disabled}
      data-slot="multi-select"
      data-placeholder={selectedLabels.length ? undefined : ''}
      data-state={open ? 'open' : 'closed'}
      className={cn(
        controlVariants({ size: sz }),
        'justify-between gap-2 text-start data-[placeholder]:text-muted-foreground data-[state=open]:border-ring data-[state=open]:ring-[3px] data-[state=open]:ring-ring/50',
        className,
      )}
    >
      <TriggerValue labels={selectedLabels} placeholder={L.placeholder} />
      <Icon name={open ? 'arrow-up-2' : 'arrow-down-2'} className="text-muted-foreground" aria-hidden="true" />
    </button>
  )

  if (desktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent id={listId} align="start" className="w-(--radix-popover-trigger-width) min-w-56 p-1">
          <Command>
            {searchable && <CommandInput placeholder={L.search} aria-label={L.search} />}
            <CommandList>
              <CommandEmpty>{L.empty}</CommandEmpty>
              <Rows options={options} value={value} onToggle={(v) => onChange?.(toggleValue(value, v, options))} />
            </CommandList>
          </Command>
          <div className="flex items-center justify-between gap-2 border-t border-border px-2 pt-2 pb-1">
            <span className="type-caption text-muted-foreground" aria-live="polite">
              {L.selected(value.length)}
            </span>
            <Button type="button" variant="outline" size="sm" disabled={!value.length} onClick={() => onChange?.([])}>
              {L.clear}
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    )
  }

  const onOpenChange = (o) => {
    if (o) setDraft(value)
    setOpen(o)
  }
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent id={listId}>
        <DrawerHeader>
          <DrawerTitle>{L.title}</DrawerTitle>
          <DrawerDescription className="sr-only">{L.selected(draft.length)}</DrawerDescription>
        </DrawerHeader>
        <Command className="bg-card px-4 [&_[data-slot=command-input-wrapper]]:h-12 [&_[data-slot=command-input-wrapper]]:rounded-lg [&_[data-slot=command-input-wrapper]]:border [&_[data-slot=command-input-wrapper]]:border-input [&_[data-slot=command-input-wrapper]]:shadow-xs [&_[data-slot=command-input-wrapper]_svg]:size-5">
          {searchable && <CommandInput placeholder={L.search} aria-label={L.search} className="h-12 type-body" />}
          <CommandList className="max-h-[50dvh] px-0 pt-2">
            <CommandEmpty>{L.empty}</CommandEmpty>
            <Rows sheet options={options} value={draft} onToggle={(v) => setDraft((d) => toggleValue(d, v, options))} />
          </CommandList>
        </Command>
        <DrawerFooter>
          <Button
            type="button"
            size="xl"
            onClick={() => {
              onChange?.(draft)
              setOpen(false)
            }}
          >
            {L.apply(draft.length)}
          </Button>
          <Button type="button" variant="outline" size="xl" disabled={!draft.length} onClick={() => setDraft([])}>
            {L.clear}
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

/** Wave 3 name, kept for Services. */
export const BranchesMultiSelect = MultiSelect
