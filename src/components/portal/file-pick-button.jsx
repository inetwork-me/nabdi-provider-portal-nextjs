'use client'
// File pick button (portal composition, WAVE6_MAP Q32 / D15). The DS has no uploader yet (flagged to the design chat):
// an Outline DS Button opens a visually hidden file input; the picked file shows as a row (name · size) with a remove
// icon button. Only metadata { name, size, type } is passed on (uploads are mocked).
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Icon } from '@/components/icons'
import { IconTile } from '@/components/portal/icon-tile'
import { cn } from '@/lib/utils'

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

export function FilePickButton({
  label,
  accept,
  value,
  onChange,
  removeLabel,
  icon = 'document-upload',
  invalid,
  disabled,
  className,
  ...props
}) {
  const t = useTranslations('common')
  const ref = React.useRef(null)
  const pick = (e) => {
    const f = e.target.files?.[0]
    if (f) onChange?.({ name: f.name, size: f.size, type: f.type })
    e.target.value = ''
  }
  return (
    <div data-slot="file-pick" className={cn('flex flex-col gap-2', className)}>
      <input ref={ref} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} />
      {value ? (
        <div className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-3 py-2">
          <IconTile icon="document-text" size={32} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate type-label-sm text-foreground">
              <bdi>{value.name}</bdi>
            </span>
            {value.size != null && (
              <span className="type-caption text-muted-foreground">
                <bdi>{formatSize(value.size)}</bdi>
              </span>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={removeLabel ?? t('remove')}
            disabled={disabled}
            onClick={() => onChange?.(null)}
          >
            <Icon name="trash" size={18} />
          </Button>
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          aria-invalid={invalid || undefined}
          disabled={disabled}
          onClick={() => ref.current?.click()}
          className="self-start"
          {...props}
        >
          <Icon name={icon} size={18} />
          {label}
        </Button>
      )}
    </div>
  )
}
