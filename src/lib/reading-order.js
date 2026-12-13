import { Children } from 'react'

/**
 * Button groups get children in English reading order [secondary…, primary].
 * Arabic: reverse the DOM so the primary comes first (rightmost in an RTL row) and Tab follows reading order.
 * Result: the primary is visually rightmost in both languages and keyboard order = reading order.
 */
export function primaryRightmost(children, locale) {
  const list = Children.toArray(children)
  return locale === 'ar' ? list.reverse() : list
}
