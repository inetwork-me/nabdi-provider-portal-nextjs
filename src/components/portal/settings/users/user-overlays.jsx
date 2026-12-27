'use client'

// Users overlays (map Pass A overlays, §7.3, Q8, Q9, Q28, Q33, Q44):
//   InviteSheet (AR 2029:8001 / EN 2031:28384) «ادعُ مستخدم»: Name · Mobile (DS PhoneInput, +966) + Email (LTR) · Role
//     Select + «يحدد وش يقدر يسوي · شوف الصلاحيات» · Sex (not drawn: drives the gendered role names, Wave 4 D14) ·
//     «الفروع» checkbox rows (a branch admin can tick their own branches only, D11) · neutral note «الدعوة صالحة 7 أيام…».
//     → settings/invite, toast invite «{name} · بالجوال والبريد».
//     Edit mode «عدّل المستخدم» (Q8, Menu User «عدّل الدور والفروع»): the description is the email, name / mobile (masked)
//     / email stay read-only (user-update takes role + branches), no 7-day note; «احفظ» → toast saved + name.
//   PauseUserAlert (AR 2029:9456 / EN 2031:28882) «توقف دخول {name}؟» + the gendered body (the bookings sentence for
//     doctors only, Q9) · «تراجع» + Destructive «أوقف الدخول» → user-pause, toast paused (info) «{name}».
//   useUserActions: resend (toast resent, info) and restore (toast restored, Q9 builder copy).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { EMAIL_RE, USER_MOBILE_RE, normalizeUserMobile } from '@/lib/domain/settings'
import { useModuleAction } from '@/hooks/use-module-action'
import { Link } from '@/i18n/navigation'
import { Alert, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { PhoneInput } from '@/components/nabdi/phone-input'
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

const sexOf = (u) => u?.sex ?? 'm'

/** The role label of a user: their own title wins (e.g. «مديرة النظام»), else the gendered role name. */
export function useRoleLabel() {
  const t = useTranslations('settings.roles')
  const locale = useLocale()
  return (u) => (u.title ? pick(u.title, locale) : t(u.role, { sex: sexOf(u) }))
}

function initial(row) {
  if (!row) return { name: '', mobile: '', email: '', role: '', sex: 'm', branchIds: [] }
  return { name: '', mobile: '', email: row.email ?? '', role: row.role, sex: sexOf(row), branchIds: row.branchIds }
}

/** row: a usersPage row (edit) or null (invite). roles: ROLES keys. branches: [{ id, name }]. assignable: branch ids. */
export function InviteSheet({ open, onOpenChange, row, roles, branches, assignable, orgAdmin }) {
  const t = useTranslations('settings.sheets.invite')
  const ts = useTranslations('settings')
  const te = useTranslations('settings.errors')
  const locale = useLocale()
  const uid = React.useId()
  const { run, pending } = useModuleAction('settings')
  const edit = Boolean(row)
  const [form, setForm] = React.useState(() => initial(row))
  const [errors, setErrors] = React.useState({})
  const key = open ? (row?.id ?? 'new') : null
  const [last, setLast] = React.useState(null)
  if (key !== last) {
    setLast(key)
    if (key) {
      setForm(initial(row))
      setErrors({})
    }
  }
  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setErrors((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !(k in patch))))
  }
  const ids = form.branchIds === 'all' ? branches.map((b) => b.id) : form.branchIds
  const toggleBranch = (id, on) => set({ branchIds: on ? branches.map((b) => b.id).filter((x) => x === id || ids.includes(x)) : ids.filter((x) => x !== id) })

  const submit = async () => {
    const e = {}
    if (!edit) {
      if (form.name.trim().length < 2) e.name = te('nameRequired')
      if (!USER_MOBILE_RE.test(normalizeUserMobile(form.mobile))) e.mobile = te('mobileInvalid')
      if (!EMAIL_RE.test(form.email.trim())) e.email = te('emailInvalid')
    }
    if (!form.role) e.role = te('roleRequired')
    if (!ids.length) e.branchIds = te('branchRequired')
    setErrors(e)
    if (Object.keys(e).length) return
    // Every branch ticked by an all-branch admin = «كل الفروع» (an org admin keeps 'all').
    const branchIds = orgAdmin && ids.length === branches.length ? 'all' : ids
    const name = edit ? pick(row.name, locale) : form.name.trim()
    const res = edit
      ? await run('user-update', { id: row.id, role: form.role, branchIds }, { success: [ts('toasts.saved.title'), name] })
      : await run(
          'invite',
          { name, sex: form.sex, mobile: normalizeUserMobile(form.mobile), email: form.email.trim(), role: form.role, branchIds },
          { success: [ts('toasts.invite.title'), ts('toasts.invite.body', { name })] },
        )
    if (res) onOpenChange?.(false)
  }

  const err = (k) =>
    errors[k] ? (
      <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
        {errors[k]}
      </span>
    ) : null
  const inv = (k) => (errors[k] ? { 'aria-invalid': true, 'aria-describedby': `${uid}-${k}-err` } : {})
  const sexLabel = form.sex

  return (
    <ResponsiveDialog kind="sheet" open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <ResponsiveDialogContent>
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{edit ? t('editTitle') : t('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{edit ? <bdi>{row.email}</bdi> : t('description')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="invite-name" data-invalid={errors.name ? true : undefined}>
            <FieldLabel htmlFor={`${uid}-name`}>{t('name')}</FieldLabel>
            <Input
              id={`${uid}-name`}
              value={edit ? pick(row.name, locale) : form.name}
              maxLength={80}
              disabled={edit || pending}
              readOnly={edit}
              onChange={(e) => set({ name: e.target.value })}
              {...inv('name')}
            />
            {err('name')}
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field data-tour="invite-mobile" className="min-w-0" data-invalid={errors.mobile ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-mobile`}>{t('mobile')}</FieldLabel>
              <PhoneInput
                id={`${uid}-mobile`}
                value={form.mobile}
                onChange={(e) => set({ mobile: e.target.value })}
                aria-label={t('mobile')}
                disabled={edit || pending}
                {...(edit && row.mobileMasked ? { placeholder: row.mobileMasked.replace(/^0/, '') } : {})}
                {...inv('mobile')}
              />
              {err('mobile')}
            </Field>
            <Field data-tour="invite-email" className="min-w-0" data-invalid={errors.email ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-email`}>{t('email')}</FieldLabel>
              <Input
                id={`${uid}-email`}
                type="email"
                dir="ltr"
                className="text-start"
                autoComplete="off"
                value={form.email}
                maxLength={120}
                disabled={edit || pending}
                readOnly={edit}
                onChange={(e) => set({ email: e.target.value })}
                {...inv('email')}
              />
              {err('email')}
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field data-tour="invite-role" className="min-w-0" data-invalid={errors.role ? true : undefined}>
              <FieldLabel htmlFor={`${uid}-role`}>{t('role')}</FieldLabel>
              <ResponsiveSelect
                id={`${uid}-role`}
                title={t('role')}
                aria-label={t('role')}
                placeholder={t('rolePlaceholder')}
                value={form.role || undefined}
                onValueChange={(v) => set({ role: v })}
                disabled={pending}
                invalid={Boolean(errors.role)}
                options={roles.map((r) => ({ value: r, label: ts(`roles.${r}`, { sex: sexLabel }) }))}
              />
              {err('role')}
            </Field>
            <Field className="min-w-0">
              <FieldLabel htmlFor={`${uid}-sex`}>{t('sex')}</FieldLabel>
              <ResponsiveSelect
                id={`${uid}-sex`}
                title={t('sex')}
                aria-label={t('sex')}
                value={form.sex}
                onValueChange={(v) => set({ sex: v })}
                disabled={edit || pending}
                options={[
                  { value: 'm', label: t('sexM') },
                  { value: 'f', label: t('sexF') },
                ]}
              />
            </Field>
          </div>
          <FieldDescription className="-mt-2 type-caption">
            {t.rich('roleHelpLink', { link: (c) => <Link href="/settings/users/permissions" className="text-muted-foreground underline underline-offset-4 hover:text-foreground">{c}</Link> })}
          </FieldDescription>
          <FieldSet data-tour="invite-branches" className="gap-3" aria-invalid={errors.branchIds ? true : undefined}>
            <FieldLegend>{t('branches')}</FieldLegend>
            {branches.map((b) => (
              <ChoiceRow
                key={b.id}
                label={pick(b.name, locale)}
                checked={ids.includes(b.id)}
                disabled={pending || !assignable.includes(b.id)}
                onCheckedChange={(v) => toggleBranch(b.id, v === true)}
              />
            ))}
            {err('branchIds')}
          </FieldSet>
          {!edit && (
            <Alert variant="default">
              <AlertTitle className="whitespace-normal">{t('note')}</AlertTitle>
            </Alert>
          )}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {t('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour={edit ? 'staff-save' : 'invite-submit'} onClick={submit} disabled={pending} loading={pending}>
            {edit ? t('editSubmit') : t('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

export function PauseUserAlert({ user, open, onOpenChange }) {
  const t = useTranslations('settings.alerts.pauseUser')
  const ts = useTranslations('settings.toasts.paused')
  const locale = useLocale()
  const { run, pending } = useModuleAction('settings')
  if (!user) return null
  const name = pick(user.name, locale)
  const sex = sexOf(user)
  const confirm = async (e) => {
    e.preventDefault()
    const res = await run('user-pause', { id: user.id }, { success: [ts('title'), ts('body', { name })], tone: 'info' })
    if (res) onOpenChange?.(false)
  }
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && onOpenChange?.(o)}>
      <AlertDialogContent size="md">
        <AlertDialogHeader>
          <AlertDialogTitle>{t('title', { name })}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('description', { sex })}
            {user.role === 'doctor' && <> {t('bookingsNote', { sex })}</>}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" data-tour="staff-pause-confirm" onClick={confirm} disabled={pending}>
            {t('confirm')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

/** Row actions without a dialog: resend the invite (toast resent, info) and restore access (toast restored). */
export function useUserActions() {
  const t = useTranslations('settings.toasts')
  const locale = useLocale()
  const { run, pending } = useModuleAction('settings')
  return {
    pending,
    resend: (u) => run('resend-invite', { id: u.id }, { success: [t('resent.title'), t('resent.body', { name: pick(u.name, locale) })], tone: 'info' }),
    restore: (u) => run('user-resume', { id: u.id }, { success: [t('restored.title'), t('restored.body', { name: pick(u.name, locale) })] }),
  }
}
