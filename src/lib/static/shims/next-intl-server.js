/**
 * Static GitHub Pages build: stands in for `next-intl/server`. Server components run in the browser there; the static
 * page runtime calls setStaticIntl({ locale, messages }) before rendering a page, and these read it.
 */
import { createFormatter, createTranslator } from 'next-intl'

const TIME_ZONE = 'Asia/Riyadh'
let current = { locale: 'ar', messages: {} }

export function setStaticIntl(ctx) {
  current = { ...current, ...ctx }
}

const pick = (arg) => (typeof arg === 'string' || arg === undefined ? { namespace: arg } : arg)

export async function getTranslations(arg) {
  const { namespace, locale = current.locale } = pick(arg)
  return createTranslator({ locale, messages: current.messages, namespace, timeZone: TIME_ZONE })
}
export async function getLocale() {
  return current.locale
}
export async function getMessages() {
  return current.messages
}
export async function getTimeZone() {
  return TIME_ZONE
}
export async function getNow() {
  return new Date()
}
export async function getFormatter(arg) {
  const { locale = current.locale } = pick(arg) ?? {}
  return createFormatter({ locale, timeZone: TIME_ZONE })
}
export function setRequestLocale(locale) {
  current = { ...current, locale }
}
export function getRequestConfig(fn) {
  return fn
}
