'use client'
// Shim (v1.1): the DS now has File Upload (DS 132:503) + File Row (132:504) in `@/components/nabdi/file-upload`.
// Old imports keep working; builders swap the call sites to <FileUpload> and then this file can go.
import { FileUpload } from '@/components/nabdi/file-upload'

export { FileUpload, FileRow, useFilePick } from '@/components/nabdi/file-upload'

/**
 * Old API { label, accept, value, onChange, removeLabel, icon, invalid, disabled } → <FileUpload variant="button">.
 * No built-in validation or hint here (callers validated and showed errors themselves).
 */
export function FilePickButton({ label, accept, value, onChange, removeLabel, icon = 'document-upload', invalid, disabled, className, ...props }) {
  return (
    <FileUpload
      variant="button"
      types={null}
      maxBytes={null}
      hint={false}
      label={label}
      accept={accept}
      value={value}
      onChange={onChange}
      removeLabel={removeLabel}
      icon={icon}
      invalid={invalid}
      disabled={disabled}
      className={className}
      {...props}
    />
  )
}
