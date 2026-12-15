'use client'

// Logo Tile (DS 134:765): Size 72 | 64 × State Filled | Empty. Row gap-16: logo box (72 desktop / 64 at ≤ 768,
// radius-xl, 1 px border, logo object-contain; no image → primary-soft + `hospital` 32 or the fallback letter) then an
// info column gap-8: «شعار المنشأة» Label 16 · hint «صورة مربعة PNG أو SVG · حتى 2 ميجا» Caption muted · actions
// Outline sm «غيّر الشعار» (edit-2) + «شيل الشعار» (trash) — 44 px below lg. Empty: dashed box with gallery-add 22 and
// one Outline sm «ارفع الشعار» (document-upload). The caller confirms a removal (AlertDialog) before deleting.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useFilePick, validateFile } from '@/components/nabdi/file-upload'

export const LOGO_TYPES = ['image/png', 'image/svg+xml']
export const LOGO_MAX_BYTES = 2 * 1024 * 1024

const BOX = { 72: 'size-[72px]', 64: 'size-16', auto: 'size-16 lg:size-[72px]' }

/**
 * Props: { size: 72 | 64 | 'auto' (default: 64 below 1024, 72 up), src, alt, empty (no logo → Empty state), fallback
 *          (letter shown in the filled box when there is no image), title, hint, changeLabel, removeLabel, uploadLabel,
 *          onPick(meta) + onReject(reason, meta) (built-in picker: PNG/SVG ≤ 2 MB), onChange / onUpload (custom pickers),
 *          onRemove, types, maxBytes, disabled, pending, className }
 */
export function LogoTile({
  size = 'auto',
  src,
  alt = '',
  empty = false,
  fallback,
  title,
  hint,
  changeLabel,
  removeLabel,
  uploadLabel,
  onPick,
  onReject,
  onChange,
  onUpload,
  onRemove,
  types = LOGO_TYPES,
  maxBytes = LOGO_MAX_BYTES,
  disabled,
  pending,
  className,
}) {
  const t = useTranslations('common.logo')
  const titleId = React.useId()
  const picker = useFilePick({
    accept: [...types, ...(types.includes('image/svg+xml') ? ['.svg'] : []), ...(types.includes('image/png') ? ['.png'] : [])].join(','),
    onPick: (meta) => {
      const reason = validateFile(meta, { types, maxBytes })
      if (reason) onReject?.(reason, meta)
      else onPick?.(meta)
    },
  })
  const off = disabled || pending

  return (
    <div data-slot="logo-tile" data-state={empty ? 'empty' : 'filled'} className={cn('flex items-start gap-4', className)}>
      {picker.input}
      <div
        className={cn(
          'flex shrink-0 items-center justify-center overflow-hidden rounded-xl',
          BOX[size] ?? BOX.auto,
          empty
            ? 'border-[1.5px] border-dashed border-input bg-card text-primary'
            : src
              ? 'border border-border bg-card'
              : 'bg-primary-soft text-primary',
        )}
      >
        {empty ? (
          <Icon name="gallery-add" size={22} aria-hidden="true" />
        ) : src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={alt} className="size-full object-contain p-1" />
        ) : fallback ? (
          <span aria-hidden="true" className="type-h4">{fallback}</span>
        ) : (
          <Icon name="hospital" size={32} aria-hidden="true" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-col">
          <span id={titleId} className="type-label text-foreground">{title ?? t('title')}</span>
          <span className="type-caption text-muted-foreground">{hint ?? t('hint')}</span>
        </div>
        <div role="group" aria-labelledby={titleId} className="flex flex-wrap items-center gap-2">
          {empty ? (
            <Button type="button" variant="outline" size="sm" disabled={off} loading={pending} onClick={onUpload ?? picker.open}>
              <Icon name="document-upload" />
              {uploadLabel ?? t('upload')}
            </Button>
          ) : (
            <>
              <Button type="button" variant="outline" size="sm" disabled={off} onClick={onChange ?? picker.open}>
                <Icon name="edit-2" />
                {changeLabel ?? t('change')}
              </Button>
              {onRemove && (
                <Button type="button" variant="outline" size="sm" disabled={off} onClick={onRemove}>
                  <Icon name="trash" />
                  {removeLabel ?? t('remove')}
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
