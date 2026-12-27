'use client'

// Remove service alert (38:20149 / EN 41:25832, WAVE2_MAP §3.2): DS AlertDialog, tone destructive, no ×.
//   «تشيل رنين مغناطيسي للركبة من الخطة؟» · «ينقص إجمالي الخطة 850.00 ر.س.» · «لا، خلّه» · «إيه، شيلها» (destructive).
import { useLocale, useTranslations } from 'next-intl'
import { pick } from '@/lib/format'
import { formatMoney } from '@/lib/money'
import { inSentence } from './case-format'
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

/** line: the plan line to remove (null = closed); subtotal (halalas); onConfirm(line). */
export function RemoveServiceDialog({ line, subtotal = 0, onOpenChange, onConfirm }) {
  const t = useTranslations('bookings.dialogs.removeService')
  const locale = useLocale()
  return (
    <AlertDialog open={Boolean(line)} onOpenChange={onOpenChange}>
      <AlertDialogContent size="md" tone="destructive">
        <AlertDialogHeader>
          <AlertDialogTitle>{line ? t('title', { name: inSentence(pick(line.name, locale), locale) }) : ''}</AlertDialogTitle>
          <AlertDialogDescription>{t('body', { amount: formatMoney(subtotal, locale, { inline: true }) })}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
          <AlertDialogAction data-tour="removeservice-confirm" onClick={() => onConfirm?.(line)}>{t('confirm')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
