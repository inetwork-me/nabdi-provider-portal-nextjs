'use client'

// Small client helpers of the Visit detail + its dialogs (builder B, Wave 4).
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'

/** Drawn channel order of the tracking link / approval request (no Printed: map §7.3 / §7.5). */
export const LINK_CHANNELS = ['sms', 'whatsapp', 'app', 'email']

/** «نواف الزهراني» → «نواف» (toasts, dialog titles: «راسل نواف», «نوصلك بنواف»). */
export const firstName = (name, locale) => pick(name, locale).split(/\s+/)[0] ?? ''

/**
 * Channel rows from the patient's profile (availability booleans only, never contacts):
 * [{ key, label, detail, disabledReason, checked }] in drawn order. An unavailable channel stays visible, disabled,
 * with its reason («ما عندنا بريدها»), never hidden (brief §6f).
 */
export function useChannelRows(patient) {
  const tc = useTranslations('homeCare.channels')
  const td = useTranslations('homeCare.detail.channelDesc')
  const sex = patient?.sex ?? 'm'
  return LINK_CHANNELS.map((key) => {
    const available = Boolean(patient?.channels?.[key])
    return {
      key,
      label: tc(key),
      detail: td(key, { sex }),
      disabledReason: available ? undefined : tc(`missing.${key}`, { sex }),
      checked: available,
    }
  })
}

/** The default pick: every available channel (Figma: SMS · WhatsApp · Nabdi app checked). */
export const availableKeys = (patient) => LINK_CHANNELS.filter((k) => patient?.channels?.[k])

/** «رسالة نصية · واتساب · تطبيق نبضي» for the link toast. */
export function useChannelList() {
  const tc = useTranslations('homeCare.channels')
  return (keys = []) =>
    LINK_CHANNELS.filter((k) => keys.includes(k))
      .map((k) => tc(k))
      .join(' · ')
}

/** Names in the current locale. */
export function useNames() {
  const locale = useLocale()
  return {
    full: (n) => pick(n, locale),
    first: (n) => firstName(n, locale),
    locale,
  }
}
