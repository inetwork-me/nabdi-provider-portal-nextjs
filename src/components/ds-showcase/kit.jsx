import { useLocale } from 'next-intl'
import { cn } from '@/lib/utils'

/** Pick showcase copy by locale: t({ ar: '…', en: '…' }). Copy must be word-for-word from Figma. */
export function useL() {
  const locale = useLocale()
  return (pair) => (typeof pair === 'string' ? pair : pair[locale])
}

/** One DS set on the showcase. id = anchor, figma = DS node id (e.g. "6:2050"). */
export function Section({ id, title, figma, code, children, className }) {
  return (
    <section id={id} className="scroll-mt-6 border-b border-border py-10 first:pt-0">
      <header className="mb-6 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="type-h4 text-foreground">{title}</h2>
        {figma && <span className="type-caption text-muted-foreground" dir="ltr">Figma {figma}</span>}
        {code && <code className="type-caption text-muted-foreground" dir="ltr">{code}</code>}
      </header>
      <div className={cn('flex flex-col gap-6', className)}>{children}</div>
    </section>
  )
}

/** A labelled row of demos (a variant group or a state list). */
export function Demo({ label, children, className }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <div dir="auto" className="type-label-xs text-muted-foreground">{label}</div>}
      <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>
    </div>
  )
}
