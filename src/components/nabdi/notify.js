import { createElement } from 'react'
import { toast } from 'sonner'
import { ToastCard } from '@/components/ui/sonner'

/**
 * The only way to show a toast (Figma Toast 13:209).
 *   notify.success('Listing is live', { description: '380 boxes are on the market', action: { label: 'View', onClick } })
 * Success / info / warning close after 5 s; errors stay until dismissed (they get a close button).
 * opts.dismissLabel: aria-label for the close button (default by document language).
 */
const DURATION = 5000

function show(tone, title, { description, action, dismissLabel, id } = {}) {
  const sticky = tone === 'error'
  const label = dismissLabel ?? (typeof document !== 'undefined' && document.documentElement.lang === 'ar' ? 'سكّر' : 'Dismiss')
  return toast.custom(
    (tid) =>
      createElement(ToastCard, {
        tone,
        title,
        description,
        action: action && {
          label: action.label,
          onClick: () => {
            action.onClick?.()
            toast.dismiss(tid)
          },
        },
        onDismiss: sticky ? () => toast.dismiss(tid) : undefined,
        dismissLabel: label,
      }),
    { duration: sticky ? Infinity : DURATION, id },
  )
}

export const notify = {
  success: (title, opts) => show('success', title, opts),
  info: (title, opts) => show('info', title, opts),
  warning: (title, opts) => show('warning', title, opts),
  error: (title, opts) => show('error', title, opts),
  dismiss: (id) => toast.dismiss(id),
}
