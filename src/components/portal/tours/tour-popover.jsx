'use client'

// Tour step popover (Wave 7, map Q24, D12; v1.1 #11 drawn in C 2042:16615: anchored AR 2042:17173 / EN 2046:17851,
// centred AR 2042:17410 / EN 2046:17896): DS Popover + Badge Secondary Soft + Progress + Button only. 320 wide: role badges · tour name · step title + body · Progress «خطوة 2 من 5» ·
// footer «التالي» (primary; «خلصت» on the last step) · «رجوع» (outline) · «سكّر الجولة» (outline). Arabic: primary
// rightmost, then back, then close; English: primary last (primaryRightmost).
// Anchored to the step's element through a virtual ref (the element itself; no arrow, as drawn), or centred at 30 % from
// the top when there is none. The anchor gets a ring (DS ring token) drawn as a fixed overlay, so the page layout never changes.
// Non-modal: the real control stays clickable; outside clicks never close it; Esc closes the tour. Focus moves to the
// primary button on every step (returned to where it was when the tour ends, in the provider).
// z-60: above page dialogs / sheets (z-50), so steps inside a dialog stay readable and clickable.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { createPortal } from 'react-dom'
import { ROLES, ROLE_LABELS } from '@/lib/domain/roles'
import { tourRoles } from '@/lib/domain/tours'
import { primaryRightmost } from '@/lib/reading-order'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverAnchor, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle } from '@/components/ui/popover'
import { Progress } from '@/components/ui/progress'
import { placeFor, progressValue, roleBadges } from './tour-engine'

/** The anchor's live box (scroll, resize, layout shifts), for the ring overlay. */
function useRect(el) {
  const [rect, setRect] = React.useState(null)
  React.useEffect(() => {
    if (!el) return undefined
    let raf = 0
    const read = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      setRect((p) => (p && p.top === r.top && p.left === r.left && p.width === r.width && p.height === r.height ? p : { top: r.top, left: r.left, width: r.width, height: r.height }))
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    schedule()
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    const ro = new ResizeObserver(schedule)
    ro.observe(el)
    const timer = setInterval(schedule, 250)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
      ro.disconnect()
      clearInterval(timer)
    }
  }, [el])
  return el ? rect : null
}

function Ring({ rect }) {
  if (!rect || typeof document === 'undefined') return null
  const pad = 4
  return createPortal(
    <div
      aria-hidden="true"
      data-slot="tour-ring"
      className="pointer-events-none fixed z-[60] rounded-lg ring-2 ring-ring ring-offset-2 ring-offset-background transition-[top,left,width,height] duration-150 motion-reduce:transition-none"
      style={{ top: rect.top - pad, left: rect.left - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }}
    />,
    document.body,
  )
}

const point = (x, y) => ({ x, y, top: y, left: x, right: x, bottom: y, width: 0, height: 0, toJSON() {} })
/** v1.1 #11: a point 30 % down the viewport; the centred popover's top edge sits on it, horizontally centred. */
const CENTRE = { getBoundingClientRect: () => point(window.innerWidth / 2, Math.round(window.innerHeight * 0.3)) }

/**
 * Where the popover sits for an anchor box (placeFor in tour-engine): short anchors → below (flips above when there
 * is no room); tall ones (the nav, a column) → beside them on the roomier side; big blocks (the staff grid, a
 * whole card list) → inside, under the block's visible top edge.
 */
function usePlacement(anchor, rect) {
  const inDialog = Boolean(anchor?.closest('[role="dialog"], [role="alertdialog"]'))
  const place = rect ? placeFor(rect, { width: window.innerWidth, height: window.innerHeight }, { preferBeside: inDialog }) : { mode: 'below' }
  const inside = React.useMemo(
    () =>
      anchor && {
        getBoundingClientRect: () => {
          const r = anchor.getBoundingClientRect()
          return point(r.left + r.width / 2, Math.max(r.top, 72) + 16)
        },
      },
    [anchor],
  )
  if (!anchor) return { ref: CENTRE, side: 'bottom', align: 'center' }
  if (place.mode === 'inside') return { ref: inside, side: 'bottom', align: 'center' }
  if (place.mode === 'beside') return { ref: anchor, side: place.side, align: 'start' }
  return { ref: anchor, side: 'bottom', align: 'start' }
}

export function TourPopover({ tourKey, index, total, step, anchor, noRow, last, onNext, onBack, onClose }) {
  const t = useTranslations('tours')
  const locale = useLocale()
  const primaryRef = React.useRef(null)
  const rect = useRect(anchor)
  const ids = React.useId()
  const n = step.n
  const title = t.has(`${tourKey}.steps.${n}.title`) ? t(`${tourKey}.steps.${n}.title`) : t(`${tourKey}.title`)
  const body = t.has(`${tourKey}.steps.${n}.body`) ? t(`${tourKey}.steps.${n}.body`) : null
  const badges = roleBadges(tourRoles(tourKey), {
    labels: Object.fromEntries(ROLES.map((r) => [r, ROLE_LABELS[r]?.[locale] ?? r])),
    scopeWord: (s) => (t.has(`ui.scope.${s}`) ? t(`ui.scope.${s}`) : s),
    everyone: t('ui.everyone'),
    allRoles: ROLES.length,
  })
  const centred = !anchor
  const placement = usePlacement(anchor, rect)

  // Focus into the popover on each step (keyboard users land on «التالي»).
  React.useEffect(() => {
    const id = setTimeout(() => primaryRef.current?.focus({ preventScroll: true }), 30)
    return () => clearTimeout(id)
  }, [])

  const buttons = primaryRightmost(
    [
      <Button key="close" variant="outline" size="sm" onClick={onClose}>
        {t('ui.close')}
      </Button>,
      onBack ? (
        <Button key="back" variant="outline" size="sm" onClick={onBack}>
          {t('ui.back')}
        </Button>
      ) : null,
      <Button key="next" ref={primaryRef} size="sm" onClick={onNext}>
        {last ? t('ui.done') : t('ui.next')}
      </Button>,
    ].filter(Boolean),
    locale,
  )

  return (
    <>
      {!centred && <Ring rect={rect} />}
      <Popover open modal={false}>
        <PopoverAnchor virtualRef={{ current: placement.ref }} />
        <PopoverContent
          data-slot="tour-popover"
          data-tour-step={`${tourKey}:${n}`}
          data-centred={centred || undefined}
          side={placement.side}
          align={placement.align}
          sideOffset={centred ? 0 : 12}
          collisionPadding={16}
          aria-labelledby={`${ids}-title`}
          aria-describedby={body ? `${ids}-body` : undefined}
          className="z-[60] flex w-80 max-w-[calc(100vw-32px)] flex-col gap-3 shadow-lg"
          // Over a page dialog Radix turns pointer events off on the body; the tour stays clickable.
          style={{ pointerEvents: 'auto' }}
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          // A page dialog open under a step (pause, decline, check-in…) treats any pointerdown outside it as «close»: keep
          // ours from reaching its document listener, so «التالي» moves the tour without closing that dialog.
          onPointerDown={(e) => e.stopPropagation()}
          onEscapeKeyDown={(e) => {
            e.preventDefault()
            onClose()
          }}
        >
          {badges.length > 0 && (
            <div className="flex flex-wrap items-center gap-1" aria-label={t('ui.rolesLabel')}>
              {badges.map((b) => (
                <Badge key={b.key} variant="secondary">
                  {b.label}
                </Badge>
              ))}
            </div>
          )}
          <PopoverHeader className="gap-1.5">
            <span className="type-caption text-muted-foreground">{t(`${tourKey}.title`)}</span>
            <PopoverTitle id={`${ids}-title`} className="type-label text-foreground">
              {title}
            </PopoverTitle>
            {body && <PopoverDescription id={`${ids}-body`}>{body}</PopoverDescription>}
            {noRow && <p className="type-caption text-muted-foreground">{t('ui.nothingHere')}</p>}
          </PopoverHeader>
          <div className="flex flex-col gap-1.5">
            <Progress value={progressValue(index, total)} aria-label={t('ui.stepOf', { n: String(index + 1), total: String(total) })} />
            <span className="type-caption text-muted-foreground" aria-live="polite">
              {t('ui.stepOf', { n: String(index + 1), total: String(total) })}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 max-md:*:flex-1">{buttons}</div>
        </PopoverContent>
      </Popover>
    </>
  )
}
