'use client'

// File Upload (DS 132:503) + File Row (DS 132:504). One file per field (bank letter, support screenshot).
// Style=Dropzone (dialogs on desktop: drag a file or pick one) or Button (compact; phones). States: Default · Drag over
// (primary dashed border on primary-soft, «افلت الملف هنا») · Error (destructive; the hint line is replaced by the
// reason). Size md = dialogs, xl = phones (48 px button). The button opens a visually hidden file input (Enter/Space);
// after a pick a File Row replaces the trigger. Uploads are mocked: only metadata { name, size, type } is passed on.
import * as React from 'react'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'

export const FILE_MAX_BYTES = 5 * 1024 * 1024
export const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png']

const EXT = {
  'application/pdf': ['pdf'],
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/svg+xml': ['svg'],
  'image/webp': ['webp'],
}

/** `accept` attribute for a MIME list: "application/pdf,.pdf,image/jpeg,.jpg,.jpeg,…". */
export function acceptFor(types = FILE_TYPES) {
  return types.flatMap((t) => [t, ...(EXT[t] ?? []).map((e) => `.${e}`)]).join(',')
}

/**
 * Pure check of picked-file metadata. Returns null (ok) | 'type' | 'size'.
 * The type matches the MIME, or (when the browser gives none) the file extension.
 */
export function validateFile(file, { types = FILE_TYPES, maxBytes = FILE_MAX_BYTES } = {}) {
  if (!file) return null
  if (types && types.length) {
    const ext = String(file.name ?? '').split('.').pop()?.toLowerCase()
    const okType = file.type ? types.includes(file.type) : types.some((t) => (EXT[t] ?? []).includes(ext))
    if (!okType) return 'type'
  }
  if (maxBytes != null && Number(file.size) > maxBytes) return 'size'
  return null
}

/** 240 KB → { n: '240', unit: 'kb' } · 2.4 MB → { n: '2.4', unit: 'mb' } (Latin digits, one decimal for MB). */
export function fileSizeParts(bytes) {
  const b = Math.max(0, Number(bytes) || 0)
  if (b >= 1024 * 1024) return { n: String(Math.round((b / (1024 * 1024)) * 10) / 10), unit: 'mb' }
  return { n: String(Math.max(1, Math.round(b / 1024))), unit: 'kb' }
}

/** Localised size: AR «240 ك.ب» / «2.4 ميجا», EN "240 KB" / "2.4 MB". */
export function useFileSize() {
  const t = useTranslations('common.upload')
  return (bytes) => {
    const { n, unit } = fileSizeParts(bytes)
    return t(unit === 'mb' ? 'sizeMb' : 'sizeKb', { n })
  }
}

/**
 * The one hidden file input of the portal. Returns the visually hidden input to render and open() for the trigger;
 * onPick gets metadata only ({ name, size, type }).
 */
export function useFilePick({ accept, onPick }) {
  const ref = React.useRef(null)
  const pick = (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (f) onPick?.({ name: f.name, size: f.size, type: f.type })
  }
  const input = <input ref={ref} type="file" accept={accept} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={pick} />
  return { input, open: () => ref.current?.click() }
}

/**
 * File Row (DS 132:504): type tile · name (LTR, one line) + size or progress · actions.
 * Props: { file: { name, size, type }, state: 'uploading' | 'uploaded' | 'error', progress (0–100), size: 'md' | 'xl',
 *          onRemove, onCancel, onRetry, removeLabel, errorText, disabled, className }
 */
export function FileRow({
  file,
  state = 'uploaded',
  progress = 0,
  size = 'md',
  onRemove,
  onCancel,
  onRetry,
  removeLabel,
  errorText,
  disabled,
  className,
}) {
  const t = useTranslations('common.upload')
  const fmtSize = useFileSize()
  const xl = size === 'xl'
  const error = state === 'error'
  const btn = xl ? 'icon-lg' : 'icon'
  const btnCls = xl ? 'size-11' : undefined
  const pct = Math.round(Math.max(0, Math.min(100, Number(progress) || 0)))
  return (
    <div
      data-slot="file-row"
      data-state={state}
      className={cn(
        'flex items-center gap-3 rounded-lg border bg-card px-3 py-2',
        xl ? 'min-h-14' : 'min-h-11',
        error ? 'border-destructive' : 'border-border',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex shrink-0 items-center justify-center rounded-md',
          xl ? 'size-10' : 'size-8',
          error ? 'bg-destructive-soft text-destructive' : 'bg-primary-soft text-primary',
        )}
      >
        <Icon name={error ? 'danger' : 'document-text'} size={xl ? 20 : 18} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span dir="ltr" className="truncate text-left type-label-sm text-foreground rtl:text-right">
          {file?.name}
        </span>
        {state === 'uploading' ? (
          <>
            <Progress value={pct} aria-label={t('uploading', { pct })} />
            <span className="type-caption text-muted-foreground" aria-live="polite">
              {t('uploading', { pct })}
            </span>
          </>
        ) : error ? (
          <span role="alert" className="type-caption text-destructive">
            {errorText ?? t('failed')}
          </span>
        ) : (
          file?.size != null && (
            <span className="type-caption text-muted-foreground">
              <bdi>{fmtSize(file.size)}</bdi>
            </span>
          )
        )}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {state === 'uploading' && (
          <Button type="button" variant="outline" size={btn} className={btnCls} aria-label={t('cancel')} disabled={disabled} onClick={onCancel}>
            <Icon name="nabdi-x" size={xl ? 20 : 16} />
          </Button>
        )}
        {error && onRetry && (
          <Button type="button" variant="outline" size={btn} className={btnCls} aria-label={t('retry')} disabled={disabled} onClick={onRetry}>
            <Icon name="refresh" size={xl ? 20 : 16} />
          </Button>
        )}
        {state !== 'uploading' && onRemove && (
          <Button
            type="button"
            variant="outline"
            size={btn}
            className={btnCls}
            aria-label={removeLabel ?? t('remove')}
            disabled={disabled}
            onClick={onRemove}
          >
            <Icon name="trash" size={xl ? 20 : 16} />
          </Button>
        )}
      </div>
    </div>
  )
}

/**
 * File Upload (DS 132:503).
 * Props: { variant: 'dropzone' | 'button', size: 'md' | 'xl', types (MIME list), accept (defaults from types),
 *          maxBytes (5 MB), value ({ name, size, type } | null), onChange(meta | null), onReject(reason, meta),
 *          error (null | 'type' | 'size' | string: shown instead of the hint), hint (false hides it), invalid (border only), disabled,
 *          label (button text), title / dropTitle (dropzone title), hint, icon, id, 'aria-describedby',
 *          fileState ('uploading' | 'uploaded' | 'error'), progress, onCancel, onRetry, removeLabel,
 *          demoState ('drag', showcase only), className }
 * Validates type and size itself (Error state with the Figma reason); a valid pick clears it.
 */
export function FileUpload({
  variant = 'dropzone',
  size = 'md',
  types = FILE_TYPES,
  accept,
  maxBytes = FILE_MAX_BYTES,
  value,
  onChange,
  onReject,
  error: errorProp,
  invalid,
  disabled,
  label,
  title,
  hint,
  icon = 'document-upload',
  id,
  'aria-describedby': describedBy,
  fileState = 'uploaded',
  progress,
  onCancel,
  onRetry,
  removeLabel,
  demoState,
  className,
  ...props
}) {
  const t = useTranslations('common.upload')
  const [ownError, setOwnError] = React.useState(null)
  const [dragging, setDrag] = React.useState(false)
  const drag = dragging || demoState === 'drag'
  const depth = React.useRef(0)
  const hintId = React.useId()
  const xl = size === 'xl'

  const take = (meta) => {
    const reason = validateFile(meta, { types, maxBytes })
    if (reason) {
      setOwnError(reason)
      onReject?.(reason, meta)
      return
    }
    setOwnError(null)
    onChange?.(meta)
  }
  const picker = useFilePick({ accept: accept ?? (types?.length ? acceptFor(types) : undefined), onPick: take })

  const error = errorProp ?? ownError
  const errorText = !error ? null : error === 'type' ? t('errType') : error === 'size' ? t('errSize') : error
  const hintText = hint ?? t('hint')
  const describe = [errorText || hintText !== false ? hintId : null, describedBy].filter(Boolean).join(' ') || undefined
  const bad = Boolean(error) || invalid

  if (value) {
    return (
      <div data-slot="file-upload" className={className}>
        {picker.input}
        <FileRow
          file={value}
          state={fileState}
          progress={progress}
          size={size}
          disabled={disabled}
          removeLabel={removeLabel}
          onCancel={onCancel}
          onRetry={onRetry}
          onRemove={() => onChange?.(null)}
        />
      </div>
    )
  }

  const message = errorText ? (
    <p id={hintId} role="alert" className={cn('flex items-center gap-1.5 type-caption text-destructive', variant === 'dropzone' && 'justify-center text-center')}>
      {variant === 'button' && <Icon name="danger" size={14} />}
      <span>{errorText}</span>
    </p>
  ) : hintText === false ? null : (
    <p id={hintId} className={cn('type-caption text-muted-foreground', variant === 'dropzone' && 'text-center')}>
      {hintText}
    </p>
  )

  const pickButton = (text) => (
    <Button
      type="button"
      variant="outline"
      size={xl ? 'xl' : variant === 'dropzone' ? 'sm' : 'default'}
      id={id}
      disabled={disabled}
      aria-invalid={bad || undefined}
      aria-describedby={describe}
      onClick={picker.open}
      className={variant === 'button' ? 'self-start' : undefined}
      {...props}
    >
      <Icon name={icon} size={xl ? 20 : 16} />
      {text}
    </Button>
  )

  if (variant === 'button') {
    return (
      <div data-slot="file-upload" data-variant="button" className={cn('flex flex-col items-start gap-2', className)}>
        {picker.input}
        {pickButton(label ?? t('attach'))}
        {message}
      </div>
    )
  }

  const onDragEnter = (e) => {
    if (disabled) return
    e.preventDefault()
    depth.current += 1
    setDrag(true)
  }
  const onDragOver = (e) => {
    if (disabled) return
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
  }
  const onDragLeave = () => {
    depth.current = Math.max(0, depth.current - 1)
    if (depth.current === 0) setDrag(false)
  }
  const onDrop = (e) => {
    if (disabled) return
    e.preventDefault()
    depth.current = 0
    setDrag(false)
    const f = e.dataTransfer?.files?.[0]
    if (f) take({ name: f.name, size: f.size, type: f.type })
  }

  return (
    <div
      data-slot="file-upload"
      data-variant="dropzone"
      data-state={drag ? 'drag' : error ? 'error' : 'idle'}
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn(
        'flex w-full flex-col items-center gap-3 rounded-lg border-[1.5px] border-dashed bg-card p-6 transition-colors',
        drag ? 'border-primary bg-primary-soft' : bad ? 'border-destructive' : 'border-input',
        disabled && 'opacity-50',
        className,
      )}
    >
      {picker.input}
      <span
        aria-hidden="true"
        className={cn(
          'flex shrink-0 items-center justify-center rounded-full',
          xl ? 'size-12' : 'size-10',
          error && !drag ? 'bg-destructive-soft text-destructive' : drag ? 'bg-card/70 text-primary' : 'bg-primary-soft text-primary',
        )}
      >
        <Icon name={error && !drag ? 'danger' : 'document-upload'} size={xl ? 24 : 20} />
      </span>
      <p className={cn('text-center text-foreground', xl ? 'type-body' : 'type-label')}>{drag ? t('dropOver') : (title ?? t('dropTitle'))}</p>
      {drag ? (
        hintText !== false && <p className="text-center type-caption text-muted-foreground">{hintText}</p>
      ) : (
        <>
          {message}
          {pickButton(label ?? t('pick'))}
        </>
      )}
    </div>
  )
}
