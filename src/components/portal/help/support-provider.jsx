'use client'

// Support dialog (builder C, Wave 6; «كلّم الدعم» AR 2029:8528 / EN 2031:28587, map §2.3, §7.7, Q36, Q39) + the app-wide
// provider that opens it.
//   <SupportProvider branches={[{ id, name, short }]} branchId="aziziyah"> … </SupportProvider>   (app layout, lead)
//   const support = useSupport(); support.open({ topic: 'settings', managerName: 'عبدالله الشهري' })
// Fields: «الموضوع» Select (the 6 Help topics; preset from the caller, else empty with «اختر الموضوع») · «الفرع» Select
// (the user's branches, default = the working branch) · «وش المشكلة؟» Textarea (10–1000, no mobile / ID / email:
// personalDataIn) · «أرفق صورة» (gallery; PNG / JPG ≤ 5 MB, mocked: name + size only) · neutral info note.
// Footer: Outline «إلغاء» + Primary «أرسل التذكرة» (primary rightmost in both languages) → help/ticket → toast
// «انرسلت التذكرة · NB-T-30455 · نرد خلال يوم عمل»; the page re-reads (the new ticket tops «تذاكركم» on /help).
// Server field errors (422) land under their field; anything else is a toast.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useModuleAction } from '@/hooks/use-module-action'
import { notify } from '@/components/nabdi/notify'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogClose,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'
import { FileUpload } from '@/components/nabdi/file-upload'
import { useIsDesktop } from '@/hooks/use-media-query'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Textarea } from '@/components/ui/textarea'
import { HELP_TOPICS, IMAGE_MAX_BYTES, IMAGE_TYPES, TICKET_MAX, TICKET_MIN } from '@/lib/domain/help'
import { personalDataIn } from '@/lib/domain/reviews'
import { pick } from '@/lib/format'

const SupportCtx = React.createContext(null)

/** { open({ topic?, branchId?, managerName? }) } — null outside a provider. */
export function useSupport() {
  return React.useContext(SupportCtx)
}

const FIELD_OF = {
  topicRequired: 'topic',
  branchRequired: 'branch',
  textRequired: 'text',
  tooShort: 'text',
  tooLong: 'text',
  personalData: 'text',
  imageType: 'image',
  imageTooBig: 'image',
}

/** Client checks, same rules as the server (help/ticket). → { field: errorKey } */
function validate({ topic, branchId, text, image }) {
  const e = {}
  if (!topic) e.topic = 'topicRequired'
  if (!branchId) e.branch = 'branchRequired'
  const s = text.trim()
  if (!s) e.text = 'textRequired'
  else if (s.length < TICKET_MIN) e.text = 'tooShort'
  else if (s.length > TICKET_MAX) e.text = 'tooLong'
  else if (personalDataIn(s)) e.text = 'personalData'
  if (image && !IMAGE_TYPES.includes(image.type)) e.image = 'imageType'
  else if (image && image.size > IMAGE_MAX_BYTES) e.image = 'imageTooBig'
  return e
}

export function SupportDialog({ open, onOpenChange, preset, branches = [], defaultBranchId }) {
  const t = useTranslations('help')
  const locale = useLocale()
  const id = React.useId()
  const { run, pending, errorText } = useModuleAction('help')
  const [topic, setTopic] = React.useState('')
  const [branchId, setBranchId] = React.useState('')
  const [text, setText] = React.useState('')
  const [image, setImage] = React.useState(null)
  const desktop = useIsDesktop()
  const [errors, setErrors] = React.useState({})

  // Reset each time the dialog opens (preset topic / branch from the caller).
  const [lastOpen, setLastOpen] = React.useState(false)
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setTopic(preset?.topic && HELP_TOPICS.includes(preset.topic) ? preset.topic : '')
      const b = preset?.branchId ?? defaultBranchId
      setBranchId(branches.some((x) => x.id === b) ? b : branches.length === 1 ? branches[0].id : '')
      setText('')
      setImage(null)
      setErrors({})
    }
  }

  const clear = (k) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e))
  const err = (k) => (errors[k] ? errorText(errors[k]) : null)

  const submit = async () => {
    const e = validate({ topic, branchId, text, image })
    if (Object.keys(e).length) return setErrors(e)
    const body = { topic, branchId, text: text.trim() }
    if (image) body.image = image
    try {
      await run('ticket', body, {
        silent: true,
        success: (r) => [t('toasts.ticket.title'), t('toasts.ticket.body', { id: r?.ticket?.id ?? '' })],
      })
      onOpenChange(false)
    } catch (x) {
      const field = FIELD_OF[x.code]
      if (field) setErrors((s) => ({ ...s, [field]: x.code }))
      else notify.error(errorText(x.code))
    }
  }

  const topicOptions = HELP_TOPICS.map((k) => ({ value: k, label: t(`topics.${k}`) }))
  const branchOptions = branches.map((b) => ({ value: b.id, label: pick(b.short ?? b.name, locale) }))

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('support.title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{preset?.managerName ? t('support.descManager', { name: preset.managerName }) : t('support.desc')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-tour="support-topic" data-invalid={errors.topic ? true : undefined}>
              <FieldLabel htmlFor={`${id}-topic`}>{t('support.topic')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-topic`}
                title={t('support.topic')}
                value={topic || undefined}
                onValueChange={(v) => {
                  setTopic(v)
                  clear('topic')
                }}
                options={topicOptions}
                placeholder={t('support.topicPlaceholder')}
                invalid={Boolean(errors.topic)}
                className="w-full"
              />
              {errors.topic && <FieldError>{err('topic')}</FieldError>}
            </Field>
            <Field data-tour="support-branch" data-invalid={errors.branch ? true : undefined}>
              <FieldLabel htmlFor={`${id}-branch`}>{t('support.branch')}</FieldLabel>
              <ResponsiveSelect
                id={`${id}-branch`}
                title={t('support.branch')}
                value={branchId || undefined}
                onValueChange={(v) => {
                  setBranchId(v)
                  clear('branch')
                }}
                options={branchOptions}
                invalid={Boolean(errors.branch)}
                className="w-full"
              />
              {errors.branch && <FieldError>{err('branch')}</FieldError>}
            </Field>
          </div>
          <Field data-tour="support-text" data-invalid={errors.text ? true : undefined}>
            <FieldLabel htmlFor={`${id}-text`}>{t('support.problem')}</FieldLabel>
            <Textarea
              id={`${id}-text`}
              value={text}
              maxLength={TICKET_MAX + 200}
              aria-invalid={errors.text ? true : undefined}
              aria-describedby={errors.text ? `${id}-text-err` : undefined}
              className="min-h-24 resize-none"
              onChange={(e) => {
                setText(e.target.value)
                clear('text')
              }}
            />
            {errors.text && <FieldError id={`${id}-text-err`}>{err('text')}</FieldError>}
          </Field>
          <Field data-invalid={errors.image ? true : undefined}>
            {/* v1.1 #1: File Upload, Style=Button (C 2029:8528 «أرفق صورة»), images only; no hint line as drawn. */}
            <FileUpload
              variant="button"
              size={desktop ? 'md' : 'xl'}
              label={t('support.attach')}
              icon="gallery"
              types={IMAGE_TYPES}
              maxBytes={IMAGE_MAX_BYTES}
              hint={false}
              value={image}
              removeLabel={t('support.removeAttachment')}
              error={!image && errors.image ? err('image') : null}
              invalid={Boolean(errors.image)}
              onReject={(reason) => setErrors((s) => ({ ...s, image: reason === 'type' ? 'imageType' : 'imageTooBig' }))}
              onChange={(f) => {
                setImage(f)
                setErrors((s) => ({ ...s, image: undefined }))
              }}
            />
            {image && errors.image && <FieldError>{err('image')}</FieldError>}
          </Field>
          <Alert>
            <AlertTitle className="type-body-sm">{t('support.note')}</AlertTitle>
          </Alert>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('support.cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="support-submit" onClick={submit} disabled={pending} loading={pending}>
            {t('support.submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

/**
 * App-wide Support dialog. branches: the user's branches ({ id, name, short } — the shell props), branchId: the working
 * branch. Mount once (app layout); pages call useSupport().open(…).
 */
export function SupportProvider({ branches = [], branchId = null, children }) {
  const [state, setState] = React.useState({ open: false, preset: null })
  const open = React.useCallback((preset = null) => setState({ open: true, preset }), [])
  const value = React.useMemo(() => ({ open }), [open])
  return (
    <SupportCtx.Provider value={value}>
      {children}
      <SupportDialog open={state.open} preset={state.preset} branches={branches} defaultBranchId={branchId} onOpenChange={(o) => setState((s) => ({ ...s, open: o }))} />
    </SupportCtx.Provider>
  )
}

/** Uses the app-wide provider when the layout mounts one; otherwise mounts its own (e.g. /help before the connect step). */
export function EnsureSupport({ branches, branchId, children }) {
  const outer = useSupport()
  if (outer) return children
  return (
    <SupportProvider branches={branches} branchId={branchId}>
      {children}
    </SupportProvider>
  )
}
