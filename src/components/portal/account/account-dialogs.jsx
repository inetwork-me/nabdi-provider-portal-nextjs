'use client'

// The user menu's «ملفي الشخصي» and «تغيير كلمة المرور» (2026-12-28). Before, both opened Settings › Users, which only
// admins can open (every other role bounced to the dashboard). No own screen is drawn in Figma, so these are DS
// ResponsiveDialogs (Dialog ≥768, Bottom Sheet below) built from DS parts only:
// - Profile: the signed-in user's own details, read only (name, role, email, mobile, branches, two-step check, last
//   password change; from the shell's `user.account`, this user only). Admins also get «إدارة المستخدمين» → Settings › Users.
// - Password: DS Password inputs (current / new / confirm) → POST /api/actions/shell/password (rule in
//   src/lib/domain/password.js, checked here inline and again by the route).
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { pick } from '@/lib/format'
import { formatHijri } from '@/lib/dates'
import { PASSWORD_FIELD, passwordProblem } from '@/lib/domain/password'
import { useModuleAction } from '@/hooks/use-module-action'
import { useIsDesktop } from '@/hooks/use-media-query'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Separator } from '@/components/ui/separator'
import { PasswordInput } from '@/components/nabdi/password-input'
import {
  ResponsiveDialog,
  ResponsiveDialogBody,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from '@/components/nabdi/responsive-dialog'

function Row({ label, children }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-4 py-3">
      <span className="shrink-0 type-body-sm text-muted-foreground">{label}</span>
      <span className="min-w-0 text-end type-body-sm text-foreground">{children}</span>
    </div>
  )
}

export function ProfileDialog({ user, open, onOpenChange, onChangePassword }) {
  const t = useTranslations('shell.account')
  const locale = useLocale()
  const router = useRouter()
  if (!user) return null
  const a = user.account ?? {}
  const admin = a.roleKey === 'admin'
  const branches = a.branchIds === 'all' ? t('allBranches') : (user.branchNames ?? []).map((n) => pick(n, locale)).join('، ') || '—'
  const changed = a.passwordChangedAt ? formatHijri(a.passwordChangedAt.slice(0, 10), locale) : t('never')
  const rows = [
    ['name', pick(user.name, locale)],
    ['role', pick(user.role, locale) || '—'],
    ['email', <bdi key="e">{a.email ?? '—'}</bdi>],
    ['mobile', <bdi key="m" dir="ltr">{a.mobile ?? '—'}</bdi>],
    ['branches', branches],
    ['twoStep', <Badge key="2" variant={a.twoStep ? 'success' : 'secondary'}>{a.twoStep ? t('twoStepOn') : t('twoStepOff')}</Badge>],
    ['passwordChanged', changed],
  ]
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent data-tour="account-profile">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{t('profileTitle')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{admin ? t('profileBodyAdmin') : t('profileBody')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-0">
          {rows.map(([k, v], i) => (
            <React.Fragment key={k}>
              {i > 0 && <Separator />}
              <Row label={t(`fields.${k}`)}>{v}</Row>
            </React.Fragment>
          ))}
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          {admin ? (
            <Button
              variant="outline"
              onClick={() => {
                onOpenChange(false)
                router.push('/settings/users')
              }}
            >
              {t('manageUsers')}
            </Button>
          ) : (
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t('close')}
            </Button>
          )}
          <Button
            data-tour="account-change-password"
            onClick={() => {
              onOpenChange(false)
              onChangePassword?.()
            }}
          >
            {t('changePassword')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}

const EMPTY = { current: '', next: '', confirm: '' }

export function PasswordDialog({ open, onOpenChange }) {
  const t = useTranslations('shell.account')
  const te = useTranslations('shell.errors')
  const uid = React.useId()
  const desktop = useIsDesktop()
  const { run, pending } = useModuleAction('shell')
  const [form, setForm] = React.useState(EMPTY)
  const [error, setError] = React.useState(null) // { field, code }
  const [was, setWas] = React.useState(open)
  if (open !== was) {
    setWas(open)
    if (open) {
      setForm(EMPTY)
      setError(null)
    }
  }
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (error?.field === k) setError(null)
  }
  const submit = async (e) => {
    e?.preventDefault()
    const code = passwordProblem(form)
    if (code) return setError({ field: PASSWORD_FIELD[code], code })
    const res = await run('password', form, { success: [t('toastTitle'), t('toastBody')] })
    if (res) onOpenChange(false)
  }
  const size = desktop ? 'default' : 'xl'
  const field = (k, autoComplete) => {
    const bad = error?.field === k
    return (
      <Field data-tour={`account-password-${k}`} data-invalid={bad || undefined}>
        <FieldLabel htmlFor={`${uid}-${k}`}>{t(`password.${k}`)}</FieldLabel>
        <PasswordInput
          id={`${uid}-${k}`}
          size={size}
          value={form[k]}
          onChange={set(k)}
          autoComplete={autoComplete}
          disabled={pending}
          aria-invalid={bad || undefined}
          aria-describedby={bad ? `${uid}-${k}-err` : k === 'next' ? `${uid}-hint` : undefined}
        />
        {k === 'next' && !bad && <FieldDescription id={`${uid}-hint`}>{t('password.hint')}</FieldDescription>}
        {bad && (
          <span id={`${uid}-${k}-err`} role="alert" className="type-caption text-destructive">
            {te(error.code)}
          </span>
        )}
      </Field>
    )
  }
  return (
    <ResponsiveDialog kind="dialog" open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent data-tour="account-password">
        <form onSubmit={submit} noValidate className="contents">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>{t('passwordTitle')}</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>{t('passwordBody')}</ResponsiveDialogDescription>
          </ResponsiveDialogHeader>
          <ResponsiveDialogBody className="gap-4">
            {field('current', 'current-password')}
            {field('next', 'new-password')}
            {field('confirm', 'new-password')}
          </ResponsiveDialogBody>
          <ResponsiveDialogFooter>
            <Button type="button" variant="outline" disabled={pending} onClick={() => onOpenChange(false)}>
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={pending} data-tour="account-password-save">
              {t('save')}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
