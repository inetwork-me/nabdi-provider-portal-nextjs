'use client'

// v1.2 Dialog «رتّب جولة HC-01» (B 2072:15881 / EN 2073:23402; toast 2072:16256 / 2073:22945).
// One bordered list: done / current stops are locked (lock icon, «خلصت» / «الحين عنده»), the rest have a drag handle
// (pointer drag — mouse, pen, touch — and keyboard: ↑ / ↓ on the focused handle; 44 px handles below 768). A stop whose
// arrival time changes is tinted primary-soft with «توصل 3:40 م بدل 3:50 م» (reorder-route { check: true }); the Info
// names who gets an SMS + WhatsApp. «إلغاء» + «احفظ الترتيب» → toast «انحفظ ترتيب الجولة». Patient names only.
import * as React from 'react'
import { useLocale, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import { pick } from '@/lib/format'
import { Icon } from '@/components/icons'
import { useModuleAction } from '@/hooks/use-module-action'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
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
import { firstName, time12 } from './format'
import { LtrCodes } from './ltr-codes'

/** Move `id` to index `to` among the unlocked slots only (locked stops keep their place). */
function moveTo(order, lockedSet, id, to) {
  const free = order.filter((x) => !lockedSet.has(x))
  const from = free.indexOf(id)
  if (from === -1 || to < 0 || to >= free.length || from === to) return order
  const next = free.slice()
  next.splice(from, 1)
  next.splice(to, 0, id)
  let k = 0
  return order.map((x) => (lockedSet.has(x) ? x : next[k++]))
}

function ReorderForm({ code, route, onClose }) {
  const t = useTranslations('homeCare.reorder')
  const th = useTranslations('homeCare')
  const locale = useLocale()
  const { run, check, pending } = useModuleAction('homeCare')
  const initial = React.useMemo(() => route.map((r) => r.visitId), [route])
  const byId = React.useMemo(() => new Map(route.map((r) => [r.visitId, r])), [route])
  const locked = React.useMemo(() => new Set(route.filter((r) => r.locked).map((r) => r.visitId)), [route])
  const [order, setOrder] = React.useState(initial)
  const [live, setLive] = React.useState('')
  const [dragging, setDragging] = React.useState(null)
  const rows = React.useRef(new Map())
  const handles = React.useRef(new Map())
  const changed = order.join() !== initial.join()
  const orderKey = order.join()

  // Who changes time with this order (nothing written).
  const [preview, setPreview] = React.useState({ key: '', changes: [] })
  React.useEffect(() => {
    if (!changed) return
    let alive = true
    check('reorder-route', { code, order: orderKey.split(','), check: true })
      .then((r) => alive && setPreview({ key: orderKey, changes: r.changes ?? [] }))
      .catch(() => alive && setPreview({ key: orderKey, changes: [] }))
    return () => {
      alive = false
    }
  }, [orderKey, changed, code, check])
  const changes = changed && preview.key === orderKey ? preview.changes : []
  const changeOf = new Map(changes.map((c) => [c.visitId, c]))

  const free = order.filter((x) => !locked.has(x))
  const move = (id, to, focus = false) => {
    const next = moveTo(order, locked, id, to)
    if (next === order) return
    setOrder(next)
    const r = byId.get(id)
    setLive(t('moved', { patient: pick(r?.patient?.name, locale), n: next.indexOf(id) + 1 }))
    if (focus) requestAnimationFrame(() => handles.current.get(id)?.focus())
  }
  const onKey = (e, id) => {
    const i = free.indexOf(id)
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      move(id, i - 1, true)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      move(id, i + 1, true)
    }
  }
  const onPointerDown = (e, id) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    setDragging(id)
  }
  const onPointerMove = (e) => {
    if (!dragging) return
    const y = e.clientY
    for (const [id, el] of rows.current) {
      if (!el || locked.has(id) || id === dragging) continue
      const box = el.getBoundingClientRect()
      if (y >= box.top && y <= box.bottom) {
        move(dragging, free.indexOf(id))
        break
      }
    }
  }
  const onPointerUp = () => setDragging(null)

  const submit = async () => {
    const res = await run(
      'reorder-route',
      { code, order },
      {
        success: (r) => {
          const names = (r.changes ?? []).map((c) => firstName(c.patient?.name, locale)).filter(Boolean)
          return [th('toasts.vehicleReordered'), names.length ? th('toasts.vehicleReorderedDesc', { code, names: names.join('، ') }) : th('toasts.vehicleReorderedNoneDesc', { code })]
        },
      },
    )
    if (res) onClose()
  }

  const names = changes.map((c) => firstName(c.patient?.name ?? byId.get(c.visitId)?.patient?.name, locale)).filter(Boolean)
  return (
    <>
      <ResponsiveDialogHeader>
        <ResponsiveDialogTitle>
          <LtrCodes text={t('title', { code })} />
        </ResponsiveDialogTitle>
        <ResponsiveDialogDescription>{t('desc')}</ResponsiveDialogDescription>
      </ResponsiveDialogHeader>
      <ResponsiveDialogBody className="gap-4">
        <ol data-tour="reorder-list" data-vaul-no-drag className="flex flex-col overflow-hidden rounded-xl border border-border" onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
          {order.map((id, i) => {
            const r = byId.get(id)
            if (!r) return null
            const c = changeOf.get(id)
            const isLocked = locked.has(id)
            const name = pick(r.patient?.name, locale)
            const state = r.status === 'done' ? t('done') : r.current ? t('now', { sex: r.patient?.sex ?? 'f' }) : c ? t('etaChanged', { new: time12(c.to, locale), old: time12(c.from, locale) }) : r.eta ? t('eta', { eta: time12(r.eta, locale) }) : ''
            return (
              <li
                key={id}
                ref={(el) => (el ? rows.current.set(id, el) : rows.current.delete(id))}
                data-state={isLocked ? 'locked' : c ? 'changed' : 'free'}
                className={cn('flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0', c && 'bg-primary-soft', dragging === id && 'bg-accent')}
              >
                {isLocked ? (
                  <span className="flex size-6 shrink-0 items-center justify-center text-muted-foreground max-md:size-11" aria-label={t('locked', { patient: name })} role="img">
                    <Icon name="lock" size={18} />
                  </span>
                ) : (
                  <button
                    type="button"
                    ref={(el) => (el ? handles.current.set(id, el) : handles.current.delete(id))}
                    aria-label={t('handle', { patient: name })}
                    aria-roledescription="sortable"
                    onKeyDown={(e) => onKey(e, id)}
                    onPointerDown={(e) => onPointerDown(e, id)}
                    className="flex size-6 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:cursor-grabbing max-md:size-11"
                  >
                    <Icon name="menu" size={18} />
                  </button>
                )}
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted type-caption tabular-nums text-muted-foreground">{i + 1}</span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('type-label-sm', isLocked ? 'text-muted-foreground' : 'text-foreground')}>{t('row', { patient: name, time: time12(r.time, locale) })}</span>
                  {state && <span className={cn('type-caption', c ? 'text-primary' : 'text-muted-foreground')}>{state}</span>}
                </div>
              </li>
            )
          })}
        </ol>
        <p aria-live="polite" className="sr-only">
          {live}
        </p>
        {changed && (
          <Alert variant="info">
            <AlertDescription className="type-label-sm">{names.length ? t('info', { names: names.join('، ') }) : t('infoNone')}</AlertDescription>
          </Alert>
        )}
      </ResponsiveDialogBody>
      <ResponsiveDialogFooter>
        <ResponsiveDialogClose asChild>
          <Button variant="outline" disabled={pending}>
            {t('cancel')}
          </Button>
        </ResponsiveDialogClose>
        <Button data-tour="reorder-save" onClick={submit} disabled={pending || !changed} loading={pending}>
          {t('submit')}
        </Button>
      </ResponsiveDialogFooter>
    </>
  )
}

/** code + route (vehicleDetail().route). */
export function ReorderDialog({ open, onOpenChange, code, route = [] }) {
  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent>{open && <ReorderForm code={code} route={route} onClose={() => onOpenChange?.(false)} />}</ResponsiveDialogContent>
    </ResponsiveDialog>
  )
}
