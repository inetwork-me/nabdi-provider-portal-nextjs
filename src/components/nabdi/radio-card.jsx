'use client'

import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'

/**
 * Radio Card (Figma 11:183). Use inside <RadioGroup>. Card rounded-xl p-4 gap-3, items centred.
 * Off: bg-card border-border. Selected: bg-accent border-[1.5px] border-primary.
 * Optional icon box size-10 rounded-lg (off bg-secondary + 20 icon secondary-foreground; selected bg-primary + primary-foreground).
 * Title Label 16 + description Body sm muted; the radio sits at the end.
 */
export function RadioCard({ value, title, description, icon, disabled, className, children, ...props }) {
  return (
    <RadioGroupPrimitive.Item
      value={value}
      disabled={disabled}
      data-slot="radio-card"
      className={cn(
        'group/radio-card flex w-full items-center gap-3 rounded-xl border border-border bg-card p-4 text-start outline-none transition-[background-color,border-color,box-shadow]',
        'hover:border-primary/40 data-[state=checked]:border-[1.5px] data-[state=checked]:border-primary data-[state=checked]:bg-accent data-[state=checked]:p-[15.5px]',
        'focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {icon && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground group-data-[state=checked]/radio-card:bg-primary group-data-[state=checked]/radio-card:text-primary-foreground">
          <Icon name={icon} size={20} />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="type-label text-foreground">{title}</span>
        {description && <span className="type-body-sm text-muted-foreground">{description}</span>}
        {children}
      </span>
      <span
        aria-hidden="true"
        className="flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-card shadow-xs group-data-[state=checked]/radio-card:border-primary"
      >
        <span className="hidden size-2 rounded-full bg-primary group-data-[state=checked]/radio-card:block" />
      </span>
    </RadioGroupPrimitive.Item>
  )
}
