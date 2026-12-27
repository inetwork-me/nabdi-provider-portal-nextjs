'use client'

// Schedule › Booking rules (AR 2008:2507 · 768 2008:3279 · EN 2016:10236 · 768 2016:11110; map §2.3, §5.3).
// Branch row (Select w220 + hint) · 6 cards in 3 rows × 2 (gap 16, equal height per row by grid stretch; one column
// below 1024 in reading order): Slot length (+ clinic overrides → Clinic slot dialog) · Booking window · No-shows ·
// Cancellation policy · Booking channels (writes branches[].channelsOff, D11) · Confirming bookings (+ reminders).
// The page-top «احفظ القواعد» saves the form (save-rules → toast T3 «انحفظت القواعد» / branch). Doctors: read-only.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { RULE_OPTIONS } from '@/lib/domain/availability'
import { notify } from '@/components/nabdi/notify'
import { useModuleAction } from '@/hooks/use-module-action'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { RadioGroup } from '@/components/ui/radio-group'
import { Textarea } from '@/components/ui/textarea'
import { ChoiceRow } from '@/components/nabdi/choice-row'
import { ResponsiveSelect } from '@/components/nabdi/responsive-select'
import { GatedButton } from '@/components/portal/bookings/requests/gated-button'
import { Icon } from '@/components/icons'
import { ScheduleTop } from '../hours/schedule-top'
import { BranchSelect } from '../hours/branch-select'
import { branchShort, count } from '../hours/format'
import { ClinicSlotDialog } from './clinic-slot-dialog'

const REMINDER_ICON = { sms: 'sms', whatsapp: 'message', app: 'notification', email: 'sms' }

function initial(rules, channels, locale) {
  const r = rules ?? {}
  const policy = typeof r.policy === 'string' ? { ar: r.policy, en: r.policy } : (r.policy ?? { ar: '', en: '' })
  return {
    slotMin: r.slotMin ?? 20,
    bufferMin: r.bufferMin ?? 5,
    windowDays: r.windowDays ?? 30,
    minNoticeMin: r.minNoticeMin ?? 120,
    sameDay: r.sameDay ?? true,
    waitlist: r.waitlist ?? true,
    noShowAfterMin: r.noShowAfterMin ?? 15,
    autoRelease: r.autoRelease ?? true,
    blockOn: r.blockAfterNoShows?.on ?? false,
    blockCount: r.blockAfterNoShows?.count ?? 3,
    freeCancelHours: r.freeCancelHours ?? 6,
    lateFee: String(Math.round((r.lateFeeHalalas ?? 0) / 100)),
    policy,
    policyText: pick(policy, locale),
    confirm: r.confirm ?? 'auto',
    channels: { ...channels },
  }
}

function RuleCard({ title, description, tour, children }) {
  return (
    <Card data-tour={tour} className="h-full gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="type-title text-foreground">{title}</h2>
        <p className="type-body-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </Card>
  )
}

/** data = rulesFor(s, { branchId }); branches = session branches. */
export function RulesView({ data, branches }) {
  const locale = useLocale()
  const t = useTranslations('schedule.rules')
  const tt = useTranslations('schedule.toasts.week')
  const { run, pending } = useModuleAction('schedule')
  const id = React.useId()
  const [f, setF] = React.useState(() => initial(data.rules, data.channels, locale))
  const [slotTarget, setSlotTarget] = React.useState(null)
  // A save rewrote the stored rules: the form starts again from them, an open dialog stays open.
  const stamp = data.rules?.updatedAt ?? ''
  const [loaded, setLoaded] = React.useState(stamp)
  if (loaded !== stamp) {
    setLoaded(stamp)
    setF(initial(data.rules, data.channels, locale))
  }
  const set = (patch) => setF((x) => ({ ...x, ...patch }))
  const ro = !data.canEdit
  const branch = branches.find((b) => b.id === data.branchId)
  const feeOk = /^\d+$/.test(f.lateFee) && Number(f.lateFee) <= 1000

  const opt = (key, label) => RULE_OPTIONS[key].map((n) => ({ value: String(n), label: label(n) }))
  const minutes = (n) => t('options.minutes', count(n))
  const notice = (n) => t(`options.notice.${n}`)

  const save = async () => {
    if (!feeOk) {
      notify.error(t('cancel.invalidFee'))
      return
    }
    await run(
      'save-rules',
      {
        branchId: data.branchId,
        rules: {
          slotMin: f.slotMin,
          bufferMin: f.bufferMin,
          windowDays: f.windowDays,
          minNoticeMin: f.minNoticeMin,
          sameDay: f.sameDay,
          waitlist: f.waitlist,
          noShowAfterMin: f.noShowAfterMin,
          autoRelease: f.autoRelease,
          blockAfterNoShows: { on: f.blockOn, count: f.blockCount },
          freeCancelHours: f.freeCancelHours,
          lateFeeHalalas: Number(f.lateFee) * 100,
          policy: { ...f.policy, [locale]: f.policyText },
          confirm: f.confirm,
        },
        channels: f.channels,
      },
      { success: [tt('rules'), branchShort(branch, locale)] },
    )
  }

  const select = (key, label, labelText, extra = {}) => (
    <Field data-tour={extra.tour}>
      <FieldLabel htmlFor={`${id}-${key}`}>{labelText}</FieldLabel>
      <ResponsiveSelect
        id={`${id}-${key}`}
        value={String(f[key])}
        onValueChange={(v) => set({ [key]: Number(v) })}
        options={opt(key, label)}
        disabled={ro}
        title={labelText}
        aria-label={labelText}
      />
      {/* Figma 2008:2507 / 2016:10236: the helper is Caption 12 regular muted. */}
      {extra.help && <FieldDescription className="type-caption">{extra.help}</FieldDescription>}
    </Field>
  )
  const toggle = (key, label, description) => (
    <ChoiceRow control="switch" label={label} description={description} checked={Boolean(f[key])} onCheckedChange={(v) => set({ [key]: v })} disabled={ro} />
  )
  const channel = (key) => (
    <ChoiceRow
      control="switch"
      label={t(`channels.${key}`)}
      description={t(`channels.${key}Desc`)}
      checked={f.channels[key]}
      onCheckedChange={(v) => set({ channels: { ...f.channels, [key]: v } })}
      disabled={ro}
    />
  )

  return (
    <>
      <ScheduleTop overrides={{ primary: { onClick: save, loading: pending, disabled: pending } }} />
      <div data-tour="rules-branch" className="flex flex-wrap items-center gap-3">
        <BranchSelect branches={branches} value={data.branchId} />
        <p className="min-w-0 flex-1 type-body-sm text-muted-foreground">{t('branchHint')}</p>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 1 · Slot length */}
        <RuleCard tour="rule-card" title={t('slot.title')} description={t('slot.description')}>
          <div className="grid grid-cols-2 gap-3">
            {select('slotMin', minutes, t('slot.slotMin'), { tour: 'rule-slot-length' })}
            {select('bufferMin', (n) => (n ? minutes(n) : t('options.noBuffer')), t('slot.bufferMin'))}
          </div>
          <div className="flex flex-col gap-2">
            <h3 className="type-label-sm text-foreground">{t('slot.overrides')}</h3>
            {data.overrides.map((o, i) => {
              const clinic = pick(o.clinic?.name, locale)
              return (
                <div key={o.clinicId} className="flex items-center justify-between gap-3 rounded-lg bg-muted px-3 py-2.5">
                  <span className="min-w-0 type-body-sm text-foreground">{clinic}</span>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary">{minutes(o.slotMin)}</Badge>
                    <GatedButton data-tour={i === 0 ? 'rule-slot-edit' : undefined} flow="slot-rules" variant="outline" size="sm" onClick={() => setSlotTarget({ clinicId: o.clinicId, slotMin: o.slotMin })} aria-label={t('slot.editAria', { clinic })}>
                      {t('slot.edit')}
                    </GatedButton>
                  </div>
                </div>
              )
            })}
            <div>
              <GatedButton data-tour="rule-slot-add" flow="slot-rules" variant="outline" size="sm" onClick={() => setSlotTarget({})}>
                <Icon name="add" size={16} />
                {t('slot.addClinic')}
              </GatedButton>
            </div>
          </div>
        </RuleCard>

        {/* 2 · Booking window */}
        <RuleCard tour="rule-window" title={t('window.title')} description={t('window.description')}>
          <div className="grid grid-cols-2 gap-3">
            {select('windowDays', (n) => t('options.days', count(n)), t('window.windowDays'), { tour: 'rule-window-days' })}
            {select('minNoticeMin', notice, t('window.minNotice'))}
          </div>
          {toggle('sameDay', t('window.sameDay'), f.minNoticeMin ? t('window.sameDayDesc', { notice: notice(f.minNoticeMin) }) : t('window.sameDayDescNone'))}
          {toggle('waitlist', t('window.waitlist'), t('window.waitlistDesc'))}
        </RuleCard>

        {/* 3 · No-shows */}
        <RuleCard tour="rule-noshow" title={t('noShow.title')} description={t('noShow.description')}>
          {select('noShowAfterMin', (n) => t('options.noShowAfter', count(n)), t('noShow.after'), { help: t('noShow.afterHelp'), tour: 'rule-noshow-after' })}
          {toggle('autoRelease', t('noShow.autoRelease'))}
          {toggle('blockOn', t('noShow.block', { count: String(f.blockCount) }), t('noShow.blockDesc'))}
        </RuleCard>

        {/* 4 · Cancellation policy */}
        <RuleCard tour="rule-cancel" title={t('cancel.title')} description={t('cancel.description')}>
          <div className="grid grid-cols-2 gap-3">
            {select('freeCancelHours', (n) => t(`options.freeCancel.${n}`), t('cancel.freeUntil'), { tour: 'rule-free-cancel' })}
            <Field data-tour="rule-late-fee" data-invalid={!feeOk || undefined}>
              <FieldLabel htmlFor={`${id}-fee`}>{t('cancel.lateFee')}</FieldLabel>
              <Input
                id={`${id}-fee`}
                inputMode="numeric"
                autoComplete="off"
                className="tabular-nums"
                value={f.lateFee}
                disabled={ro}
                onChange={(e) => set({ lateFee: e.target.value.replace(/[^\d]/g, '').slice(0, 4) })}
                aria-invalid={!feeOk || undefined}
              />
            </Field>
          </div>
          <Field data-tour="rule-policy">
            <FieldLabel htmlFor={`${id}-policy`}>{t('cancel.policy')}</FieldLabel>
            <Textarea id={`${id}-policy`} value={f.policyText} disabled={ro} maxLength={500} onChange={(e) => set({ policyText: e.target.value })} className="min-h-24" />
          </Field>
        </RuleCard>

        {/* 5 · Booking channels */}
        <RuleCard tour="rule-channels" title={t('channels.title')} description={t('channels.description')}>
          {channel('nabdi')}
          {channel('online')}
          {channel('walkin')}
        </RuleCard>

        {/* 6 · Confirming bookings */}
        <RuleCard tour="rule-confirm" title={t('confirm.title')} description={t('confirm.description')}>
          <RadioGroup data-tour="rule-confirm-mode" value={f.confirm} onValueChange={(v) => set({ confirm: v })} disabled={ro} aria-label={t('confirm.title')} className="gap-3">
            <ChoiceRow control="radio" value="auto" label={t('confirm.auto')} description={t('confirm.autoDesc')} disabled={ro} />
            <ChoiceRow control="radio" value="review" label={t('confirm.review')} description={t('confirm.reviewDesc', { min: String(data.rules?.reviewReplyMin ?? 30) })} disabled={ro} />
          </RadioGroup>
          {(data.rules?.reminders ?? []).length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 data-tour="rule-reminders" className="type-label-sm text-foreground">{t('confirm.reminders')}</h3>
              <ul className="flex flex-wrap gap-2">
                {data.rules.reminders.map((r) => (
                  <li key={`${r.before}-${r.channel}`}>
                    <Badge variant="info" className="rounded-full">
                      <Icon name={REMINDER_ICON[r.channel] ?? 'sms'} size={14} />
                      {t('confirm.reminder', { before: t(`confirm.before.${r.before}`), channel: t(`confirm.channel.${r.channel}`) })}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </RuleCard>
      </div>
      <ClinicSlotDialog
        target={slotTarget}
        onOpenChange={(o) => !o && setSlotTarget(null)}
        clinics={data.clinics}
        taken={data.overrides.map((o) => o.clinicId)}
        branch={branch}
      />
    </>
  )
}
