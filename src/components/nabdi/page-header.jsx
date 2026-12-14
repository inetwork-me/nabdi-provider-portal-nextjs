'use client'

import { Children } from 'react'
import { useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { SimpleTooltip } from '@/components/ui/tooltip'

/**
 * Button group with the Nabdi order: the PRIMARY is the visually rightmost button in both languages.
 * Pass children in logical order [secondary…, primary] (last = primary).
 * English: DOM order as given (primary last = right). Arabic: DOM order reversed (primary first = right in RTL),
 * so keyboard order also follows the reading direction.
 */
export function ActionGroup({ className, children }) {
  const rtl = useLocale() === 'ar'
  const items = Children.toArray(children)
  return <div className={cn('flex flex-wrap items-center gap-2', className)}>{rtl ? items.reverse() : items}</div>
}

/** action = { label, icon, onClick, href, linkAs, disabled } */
function ActionButton({ action, variant, size }) {
  const { label, icon, onClick, href, linkAs: L = Link, disabled } = action
  const content = (
    <>
      {icon && <Icon name={icon} size={16} />}
      {label}
    </>
  )
  if (href)
    return (
      <Button variant={variant} size={size} asChild>
        <L href={href}>{content}</L>
      </Button>
    )
  return (
    <Button variant={variant} size={size} onClick={onClick} disabled={disabled}>
      {content}
    </Button>
  )
}

function RoundPrimary({ action }) {
  const { label, icon = 'add', onClick, href, linkAs: L = Link } = action
  const btn = href ? (
    <Button size="icon" shape="round" asChild aria-label={label} className="max-lg:size-11">
      <L href={href}>
        <Icon name={icon} size={16} />
      </L>
    </Button>
  ) : (
    <Button size="icon" shape="round" aria-label={label} onClick={onClick} className="max-lg:size-11">
      <Icon name={icon} size={16} />
    </Button>
  )
  return <SimpleTooltip label={label}>{btn}</SimpleTooltip>
}

/**
 * Page Header (Figma 42:240) as Supply uses it (no breadcrumb: that lives in the Dashboard Header).
 * Desktop (lg+): title Heading 2 + description Body muted; actions [secondary Outline, primary Default with icon], primary rightmost.
 * Mobile (<lg, i.e. Supply 768 frames): title Heading 3 + description + ONE round primary Icon Button (aria-label + tooltip);
 * the secondary action disappears (put it in an action row at the page end).
 * primary / secondary = { label, icon, onClick | href, linkAs }. `actions` overrides the desktop action row.
 * variant: 'responsive' (default) | 'desktop' | 'mobile' (forced, e.g. for demos).
 * `tabs` renders a row under the header at the logical start (Segmented Tabs).
 */
export function PageHeader({ title, description, primary, secondary, actions, tabs, variant = 'responsive', className, titleAs: H = 'h1' }) {
  const desk = variant === 'desktop' ? 'flex' : variant === 'mobile' ? 'hidden' : 'hidden lg:flex'
  const mob = variant === 'desktop' ? 'hidden' : variant === 'mobile' ? 'flex' : 'flex lg:hidden'
  return (
    <div data-slot="page-header" className={cn('flex flex-col gap-4 lg:gap-6', className)}>
      {/* Desktop */}
      <div className={cn(desk, 'flex-wrap items-end justify-between gap-x-6 gap-y-4')}>
        <div className="flex min-w-0 flex-1 basis-80 flex-col gap-2">
          <H className="type-h2 text-foreground">{title}</H>
          {description && <p className="type-body text-muted-foreground">{description}</p>}
        </div>
        {(actions || primary || secondary) && (
          <ActionGroup className="shrink-0">
            {actions ?? [
              secondary && <ActionButton key="s" action={secondary} variant="outline" />,
              primary && <ActionButton key="p" action={primary} variant="default" />,
            ]}
          </ActionGroup>
        )}
      </div>
      {/* Mobile */}
      <div className={cn(mob, 'items-center justify-between gap-4')}>
        <div className="flex min-w-0 flex-col gap-1">
          <H className="type-h3 text-foreground">{title}</H>
          {description && <p className="type-body text-muted-foreground">{description}</p>}
        </div>
        {primary && <RoundPrimary action={primary} />}
      </div>
      {tabs && <div className="flex justify-start">{tabs}</div>}
    </div>
  )
}
