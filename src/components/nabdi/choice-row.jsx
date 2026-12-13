'use client'

import { useId } from 'react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'
import { RadioGroupItem } from '@/components/ui/radio-group'
import { Switch } from '@/components/ui/switch'

/**
 * Choice Row (Figma 11:148): a control + text column (Label sm + Body sm muted, gap 2), row gap 12.
 * control: 'checkbox' | 'radio' lead (at the start); 'switch' trails (at the end). Mirrors in AR via dir.
 * Checkbox/Switch: pass checked / onCheckedChange. Radio: pass value and render inside <RadioGroup>.
 */
export function ChoiceRow({
  control = 'checkbox',
  label,
  description,
  id,
  checked,
  defaultChecked,
  onCheckedChange,
  value,
  disabled,
  className,
  controlProps,
}) {
  const auto = useId()
  const cid = id ?? auto
  const descId = description ? `${cid}-desc` : undefined
  const common = { id: cid, disabled, 'aria-describedby': descId, ...controlProps }
  let ctrl
  if (control === 'radio') ctrl = <RadioGroupItem value={value} {...common} />
  else if (control === 'switch')
    ctrl = <Switch checked={checked} defaultChecked={defaultChecked} onCheckedChange={onCheckedChange} {...common} />
  else ctrl = <Checkbox checked={checked} defaultChecked={defaultChecked} onCheckedChange={onCheckedChange} {...common} />

  const trailing = control === 'switch'
  return (
    <div
      data-slot="choice-row"
      data-disabled={disabled || undefined}
      className={cn('flex min-h-[42px] w-full items-start gap-3', className)}
    >
      {!trailing && <span className="flex h-(--lh-label-sm) items-center">{ctrl}</span>}
      <span className={cn('flex min-w-0 flex-1 flex-col gap-0.5', disabled && 'opacity-50')}>
        <label htmlFor={cid} className={cn('type-label-sm text-foreground', disabled ? 'cursor-not-allowed' : 'cursor-pointer')}>
          {label}
        </label>
        {description && (
          <span id={descId} className="type-body-sm text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      {trailing && <span className="flex h-(--lh-label-sm) items-center">{ctrl}</span>}
    </div>
  )
}
