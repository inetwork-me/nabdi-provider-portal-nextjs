'use client'

import { Toaster as Sonner } from 'sonner'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useMediaQuery } from '@/hooks/use-media-query'

/**
 * Toast (Figma 13:209). Fire toasts ONLY through `notify.*` (src/components/nabdi/notify.js), never `toast()`.
 * <Toaster dir> is mounted once in Providers: bottom at the logical end on desktop (left in Arabic), top on mobile.
 */
const TONE = {
  success: { icon: 'tick-circle', wrap: 'bg-success-soft text-success' },
  info: { icon: 'info-circle', wrap: 'bg-info-soft text-info' },
  warning: { icon: 'danger', wrap: 'bg-warning-soft text-warning-soft-foreground' },
  error: { icon: 'info-circle', wrap: 'bg-destructive-soft text-destructive' },
}

/** The drawn toast; also usable as a static demo. action = { label, onClick }. */
function ToastCard({ tone = 'success', title, description, action, onDismiss, dismissLabel, className }) {
  const t = TONE[tone] ?? TONE.success
  return (
    <div
      data-slot="toast"
      data-tone={tone}
      className={cn(
        'flex w-full items-start gap-3 rounded-xl border border-border bg-popover px-4 py-3.5 text-popover-foreground shadow-lg md:w-[360px]',
        className,
      )}
    >
      <span className={cn('flex size-7 shrink-0 items-center justify-center rounded-full p-1.5', t.wrap)}>
        <Icon name={t.icon} size={16} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="type-label-sm text-foreground">{title}</div>
        {description && <div className="type-caption text-muted-foreground">{description}</div>}
      </div>
      {action && (
        <Button variant="outline" size="sm" className="shrink-0 self-center" onClick={action.onClick}>
          {action.label}
        </Button>
      )}
      {onDismiss && (
        <Button variant="ghost" size="icon-sm" className="-me-1 shrink-0 self-center" aria-label={dismissLabel} onClick={onDismiss}>
          <Icon name="nabdi-x" size={16} />
        </Button>
      )}
    </div>
  )
}

function Toaster({ dir = 'ltr', ...props }) {
  const desktop = useMediaQuery('(min-width: 768px)')
  const position = desktop ? (dir === 'rtl' ? 'bottom-left' : 'bottom-right') : 'top-center'
  return (
    <Sonner
      dir={dir}
      position={position}
      gap={12}
      visibleToasts={4}
      className="toaster group"
      style={{ '--width': '360px' }}
      toastOptions={{ unstyled: true, className: 'w-full' }}
      {...props}
    />
  )
}

export { Toaster, ToastCard }
