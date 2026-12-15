'use client'

// Photo Tile (DS 134:764): Type Photo | Add × State Default | Hover | Focus. 80×80 (72 on phones), radius-lg.
// Photo: image object-cover (placeholder = muted + gallery 24). Hover / focus-within: scrim foreground 35 % and a round
// Outline icon button 32 `more` at the TOP END (aria «خيارات الصورة») → menu «شيل الصورة» / «خلّها الصورة الرئيسية»
// (DS Dropdown Menu ≥ 768, Bottom Sheet below; on touch screens the ⋯ stays visible).
// Add: card bg, 1.5 px dashed `input`, gallery-add 20 + «أضف صورة» Label xs primary; hover = primary-soft + primary
// dashed border; focus = solid primary border + ring. Opens the file picker (JPG/PNG ≤ 5 MB).
// PhotoStrip: gap 12, max 8 photos; one row at 1440, 6 per row at 768, 4 per row (tile 72) at 390.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { ResponsiveMenu } from '@/components/nabdi/responsive-dialog'
import { useFilePick, validateFile, FILE_MAX_BYTES } from '@/components/nabdi/file-upload'

export const PHOTO_TYPES = ['image/jpeg', 'image/png']
export const PHOTO_MAX = 8

const SIZE = { 80: 'size-20', 72: 'size-[72px]', auto: 'size-[72px] md:size-20' }

/** How many tiles per row the strip shows for a viewport width (1440 → all in one row, 768 → 6, 390 → 4). */
export function photosPerRow(width, count = PHOTO_MAX) {
  if (width >= 1024) return count
  if (width >= 768) return 6
  return 4
}

/**
 * Props: { type: 'photo' | 'add', src, alt, size: 80 | 72 | 'auto', menu: [{ key, label, icon, onSelect, disabled,
 *          variant }], menuLabel, onAdd (custom add) | onPick(meta) + onReject(reason, meta) (built-in picker),
 *          types, maxBytes, label (add text), disabled, demoState ('hover' | 'focus', showcase only), className }
 */
export function PhotoTile({
  type = 'photo',
  src,
  alt = '',
  size = 80,
  menu = [],
  menuLabel,
  onAdd,
  onPick,
  onReject,
  types = PHOTO_TYPES,
  maxBytes = FILE_MAX_BYTES,
  label,
  disabled,
  demoState,
  className,
}) {
  const t = useTranslations('common.photo')
  const picker = useFilePick({
    accept: types.join(','),
    onPick: (meta) => {
      const reason = validateFile(meta, { types, maxBytes })
      if (reason) onReject?.(reason, meta)
      else onPick?.(meta)
    },
  })
  const box = cn('relative shrink-0 overflow-hidden rounded-lg', SIZE[size] ?? SIZE[80])

  if (type === 'add') {
    return (
      <>
        {picker.input}
        <button
          type="button"
          disabled={disabled}
          onClick={onAdd ?? picker.open}
          data-slot="photo-tile"
          data-type="add"
          data-demo={demoState}
          className={cn(
            box,
            'flex flex-col items-center justify-center gap-1 border-[1.5px] border-dashed border-input bg-card text-primary outline-none transition-colors',
            'hover:border-primary hover:bg-primary-soft data-[demo=hover]:border-primary data-[demo=hover]:bg-primary-soft',
            'focus-visible:border-solid focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50',
            'data-[demo=focus]:border-solid data-[demo=focus]:border-primary data-[demo=focus]:ring-[3px] data-[demo=focus]:ring-ring/50',
            'disabled:pointer-events-none disabled:opacity-50',
            className,
          )}
        >
          <Icon name="gallery-add" size={20} />
          <span className="type-label-xs">{label ?? t('add')}</span>
        </button>
      </>
    )
  }

  return (
    <div
      data-slot="photo-tile"
      data-type="photo"
      data-demo={demoState}
      className={cn(
        box,
        'group/photo bg-muted',
        'focus-within:ring-2 focus-within:ring-primary data-[demo=focus]:ring-2 data-[demo=focus]:ring-primary',
        className,
      )}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <span role="img" aria-label={alt || undefined} className="flex size-full items-center justify-center text-muted-foreground">
          <Icon name="gallery" size={24} />
        </span>
      )}
      {menu.length > 0 && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-foreground/35 opacity-0 transition-opacity group-hover/photo:opacity-100 group-data-[demo=hover]/photo:opacity-100"
          />
          <div className="absolute end-1 top-1 opacity-100 transition-opacity lg:opacity-0 lg:group-hover/photo:opacity-100 lg:group-focus-within/photo:opacity-100 lg:group-data-[demo]/photo:opacity-100">
            <ResponsiveMenu
              title={menuLabel ?? t('menu')}
              items={menu}
              trigger={
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  shape="round"
                  disabled={disabled}
                  aria-label={menuLabel ?? t('menu')}
                  className="max-lg:size-8 max-lg:after:absolute max-lg:after:-inset-1.5"
                >
                  <Icon name="more" size={16} />
                </Button>
              }
            />
          </div>
        </>
      )}
    </div>
  )
}

/**
 * Strip of Photo Tiles + the Add tile (hidden at `max`). photos: [{ key, src, alt }]; menuFor(photo, index) → menu items.
 * Other props go to the Add tile (onAdd | onPick, onReject, label, disabled).
 */
export function PhotoStrip({ photos = [], max = PHOTO_MAX, menuFor, menuLabel, className, disabled, ...addProps }) {
  return (
    <div
      data-slot="photo-strip"
      className={cn('grid grid-cols-[repeat(4,72px)] gap-3 md:grid-cols-[repeat(6,80px)] lg:flex lg:flex-wrap', className)}
    >
      {photos.slice(0, max).map((p, i) => (
        <PhotoTile key={p.key ?? i} src={p.src} alt={p.alt} size="auto" menu={menuFor?.(p, i) ?? []} menuLabel={menuLabel} disabled={disabled} />
      ))}
      {photos.length < max && <PhotoTile type="add" size="auto" disabled={disabled} {...addProps} />}
    </div>
  )
}
