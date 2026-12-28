'use client'

// Statement dialog «حمّل كشف» (AR 2010:4366 / EN 2011:17362; map §2.1, §7.5, D16, D17) + its provider.
// Mounted once by the finance layout (StatementDialogProvider), so every finance tab's page-top primary opens it:
//   const stmt = useStatementDialog()   // null outside the finance layout
//   stmt.open()                         // default: Monthly account statement, last closed Hijri month, PDF
//   stmt.open({ type: 'annual' })       // preset to a type (Statements card with two formats, D17)
//   stmt.download({ type, format })     // straight download (single-format Statements cards), default period
//   stmt.canDownload                    // the reports flow
// Body: type Select (6) · From / To = DS Date Field (display long «1 جمادى الآخرة 1448», as drawn) + shared Hijri Date Picker (Hijri first) · Branch Select (all + the
// user's branches) · Format RadioGroup in Choice Rows (a format the type lacks is disabled with its reason).
// Validation as the server (rangeError): both dates, from ≤ to, not after today, ≤ 366 days.
// Toasts: info «نجهّز الكشف» → success «نزل الملف» «PDF · <label>» (one toast, replaced). PDF = the A4 print view in
// a new tab; Excel = the CSV, fetched (refusals → error toast with the server's key) and saved.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { STATEMENT_TYPES, STATEMENT_TYPE, rangeError, statementRange } from '@/lib/domain/finance'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field'
import { RadioGroup } from '@/components/ui/radio-group'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { DateField } from '@/components/nabdi/date-field'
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
import { hijriRange, openPrint, saveFile, statementHref } from './format'

const Ctx = React.createContext(null)

/** null outside the finance layout. */
export function useStatementDialog() {
  return React.useContext(Ctx)
}

const FORMAT_LABEL = { pdf: 'PDF', excel: 'Excel' }

/** today: Riyadh ISO date · branches: [{ id, name }] (the user's) · canDownload: the reports flow. */
export function StatementDialogProvider({ today, branches = [], canDownload = false, children }) {
  const [state, setState] = React.useState({ open: false, preset: null, n: 0 })
  const run = useStatementRun()
  const value = React.useMemo(
    () => ({
      canDownload,
      today,
      open: (preset = null) => setState((s) => ({ open: true, preset, n: s.n + 1 })),
      download: ({ type, format, from, to, branch = 'all' }) => {
        const def = statementRange(type, today)
        return run({ type, format: format ?? STATEMENT_TYPE[type].formats[0], from: from ?? def.from, to: to ?? def.to, branch })
      },
    }),
    [canDownload, today, run],
  )
  return (
    <Ctx.Provider value={value}>
      {children}
      {canDownload && (
        <StatementDialog
          key={state.n}
          open={state.open}
          onOpenChange={(open) => setState((s) => ({ ...s, open }))}
          preset={state.preset}
          today={today}
          branches={branches}
          run={run}
        />
      )}
    </Ctx.Provider>
  )
}

/** The download itself (dialog submit and single-format cards). Resolves true when the file went out. */
function useStatementRun() {
  const t = useTranslations('finance')
  const tc = useTranslations('common.errors')
  const locale = useLocale()
  return React.useCallback(
    async ({ type, format, from, to, branch }) => {
      const label = `${t(`statementTypes.${type}`)} · ${hijriRange(from, to, locale, t)}`
      const id = `statement-${Date.now()}`
      notify.info(t('toasts.statement.title'), { description: t('toasts.statement.body'), id })
      const href = statementHref({ type, from, to, branch, format, locale })
      try {
        if (format === 'pdf') openPrint(href)
        else await saveFile(href)
      } catch (e) {
        notify.dismiss(id)
        notify.error(t.has(`errors.${e.code}`) ? t(`errors.${e.code}`) : tc.has(e.code) ? tc(e.code) : tc('server'))
        return false
      }
      setTimeout(() => notify.success(t('toasts.pdf.title'), { description: t('toasts.pdf.body', { format: FORMAT_LABEL[format], label }), id }), 900)
      return true
    },
    [t, tc, locale],
  )
}

function StatementDialog({ open, onOpenChange, preset, today, branches, run }) {
  const t = useTranslations('finance')
  const td = useTranslations('finance.dialogs.statement')
  const locale = useLocale()
  const id = React.useId()
  const initial = preset?.type && STATEMENT_TYPE[preset.type] ? preset.type : 'monthly'
  const def0 = statementRange(initial, today)
  const [type, setType] = React.useState(initial)
  const [from, setFrom] = React.useState(preset?.from ?? def0.from)
  const [to, setTo] = React.useState(preset?.to ?? def0.to)
  const [branch, setBranch] = React.useState('all')
  const [format, setFormat] = React.useState(preset?.format && STATEMENT_TYPE[initial].formats.includes(preset.format) ? preset.format : STATEMENT_TYPE[initial].formats[0])
  const [err, setErr] = React.useState(null)
  const [pending, setPending] = React.useState(false)

  const spec = STATEMENT_TYPE[type]
  const changeType = (v) => {
    const def = statementRange(v, today)
    setType(v)
    setFrom(def.from)
    setTo(def.to)
    setFormat((f) => (STATEMENT_TYPE[v].formats.includes(f) ? f : STATEMENT_TYPE[v].formats[0]))
    setErr(null)
  }
  const submit = async () => {
    const bad = rangeError(from, to, today)
    if (bad) return setErr(bad)
    setPending(true)
    const ok = await run({ type, format, from, to, branch })
    setPending(false)
    if (ok) onOpenChange(false)
  }

  const only = spec.formats.length === 1 ? td('only', { format: FORMAT_LABEL[spec.formats[0]] }) : null
  const branchOptions = [{ value: 'all', label: td('allBranches') }, ...branches.map((b) => ({ value: b.id, label: pick(b.name, locale) }))]

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <ResponsiveDialogContent size="default">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>{td('title')}</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>{td('desc')}</ResponsiveDialogDescription>
        </ResponsiveDialogHeader>
        <ResponsiveDialogBody className="gap-4">
          <Field data-tour="statement-type">
            <FieldLabel htmlFor={`${id}-type`}>{td('type')}</FieldLabel>
            <ResponsiveSelect
              id={`${id}-type`}
              title={td('type')}
              aria-label={td('type')}
              value={type}
              onValueChange={changeType}
              options={STATEMENT_TYPES.map((s) => ({ value: s.key, label: t(`statementTypes.${s.key}`) }))}
            />
          </Field>
          {/* Long dates («الأربعاء 11 نوفمبر 2026 م») never truncate: the two fields sit side by side when they fit and
              wrap one under the other when they don't (as the schedule date range), never past the dialog's edge. */}
          <div className="flex flex-wrap gap-3">
            <Field data-tour="statement-from" data-invalid={err ? true : undefined} className="min-w-0 flex-1 basis-[280px]">
              <FieldLabel htmlFor={`${id}-from`}>{td('from')}</FieldLabel>
              <DateField
                id={`${id}-from`}
                aria-label={td('from')}
                value={from}
                onChange={(v) => {
                  setFrom(v)
                  setErr(null)
                }}
                display="long"
                className="w-full"
                today={today}
                maxDate={today}
                invalid={Boolean(err)}
              />
            </Field>
            <Field data-invalid={err ? true : undefined} className="min-w-0 flex-1 basis-[280px]">
              <FieldLabel htmlFor={`${id}-to`}>{td('to')}</FieldLabel>
              <DateField
                id={`${id}-to`}
                aria-label={td('to')}
                value={to}
                onChange={(v) => {
                  setTo(v)
                  setErr(null)
                }}
                display="long"
                className="w-full"
                today={today}
                maxDate={today}
                invalid={Boolean(err)}
              />
            </Field>
          </div>
          {err && <FieldError className="-mt-2">{t(`errors.${err}`)}</FieldError>}
          <Field data-tour="statement-branch">
            <FieldLabel htmlFor={`${id}-branch`}>{td('branch')}</FieldLabel>
            <ResponsiveSelect id={`${id}-branch`} title={td('branch')} aria-label={td('branch')} value={branch} onValueChange={setBranch} options={branchOptions} />
          </Field>
          <FieldSet data-tour="statement-format" className="gap-2">
            <FieldLegend variant="label">{td('format')}</FieldLegend>
            <RadioGroup value={format} onValueChange={setFormat} aria-label={td('format')} className="gap-1">
              {['pdf', 'excel'].map((f) => {
                const off = !spec.formats.includes(f)
                const row = (
                  <ChoiceRow
                    key={f}
                    control="radio"
                    value={f}
                    label={<bdi>{td(f)}</bdi>}
                    description={off ? only : td(`${f}Sub`)}
                    disabled={off}
                    className="max-lg:min-h-11"
                  />
                )
                return off ? (
                  <SimpleTooltip key={f} label={only}>
                    <div>{row}</div>
                  </SimpleTooltip>
                ) : (
                  row
                )
              })}
            </RadioGroup>
          </FieldSet>
        </ResponsiveDialogBody>
        <ResponsiveDialogFooter>
          <ResponsiveDialogClose asChild>
            <Button variant="outline" disabled={pending}>
              {td('cancel')}
            </Button>
          </ResponsiveDialogClose>
          <Button data-tour="statement-submit" onClick={submit} loading={pending} disabled={pending}>
            {td('submit')}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
