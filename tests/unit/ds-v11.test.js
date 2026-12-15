// v1.1 P1: pure helpers of the new DS components (#1–#8).
import { describe, it, expect } from 'vitest'
import { validateFile, fileSizeParts, acceptFor, FILE_MAX_BYTES } from '@/components/nabdi/file-upload'
import { starFills, partialWidth, ratingValueText } from '@/components/nabdi/rating-stars'
import { splitOverflow, toggleValue, JOIN } from '@/components/nabdi/multi-select'
import { formatDateFieldLong } from '@/components/nabdi/date-field'
import { photosPerRow } from '@/components/nabdi/photo-tile'

describe('File Upload validation', () => {
  it('accepts PDF/JPG/PNG up to 5 MB', () => {
    expect(validateFile({ name: 'a.pdf', size: 240 * 1024, type: 'application/pdf' })).toBe(null)
    expect(validateFile({ name: 'a.png', size: FILE_MAX_BYTES, type: 'image/png' })).toBe(null)
  })
  it('rejects a wrong type before the size', () => {
    expect(validateFile({ name: 'a.docx', size: 99 * 1024 * 1024, type: 'application/msword' })).toBe('type')
  })
  it('rejects files over the limit', () => {
    expect(validateFile({ name: 'a.jpg', size: FILE_MAX_BYTES + 1, type: 'image/jpeg' })).toBe('size')
  })
  it('falls back to the extension when the browser gives no MIME', () => {
    expect(validateFile({ name: 'scan.JPEG', size: 10, type: '' })).toBe(null)
    expect(validateFile({ name: 'scan.heic', size: 10, type: '' })).toBe('type')
  })
  it('skips checks when types / maxBytes are null (old FilePickButton)', () => {
    expect(validateFile({ name: 'x.zip', size: 1e9, type: 'application/zip' }, { types: null, maxBytes: null })).toBe(null)
  })
  it('formats sizes with Latin digits', () => {
    expect(fileSizeParts(240 * 1024)).toEqual({ n: '240', unit: 'kb' })
    expect(fileSizeParts(2.4 * 1024 * 1024)).toEqual({ n: '2.4', unit: 'mb' })
    expect(fileSizeParts(100)).toEqual({ n: '1', unit: 'kb' })
  })
  it('builds the accept attribute', () => {
    expect(acceptFor(['application/pdf', 'image/jpeg'])).toBe('application/pdf,.pdf,image/jpeg,.jpg,.jpeg')
  })
})

describe('Rating Stars', () => {
  it('fills stars from the start with a partial one', () => {
    expect(starFills(4.6)).toEqual([1, 1, 1, 1, 0.6])
    expect(starFills(3)).toEqual([1, 1, 1, 0, 0])
    expect(starFills(7)).toEqual([1, 1, 1, 1, 1])
    expect(starFills(-1)).toEqual([0, 0, 0, 0, 0])
  })
  it('gives the clip width of the partial star', () => {
    expect(partialWidth(0.6)).toBe('60%')
    expect(partialWidth(0.25)).toBe('25%')
    expect(partialWidth(2)).toBe('100%')
  })
  it('shows one decimal', () => {
    expect(ratingValueText(5)).toBe('5.0')
    expect(ratingValueText(4.64)).toBe('4.6')
  })
})

describe('Multi-select overflow', () => {
  const labels = ['العزيزية', 'النسيم', 'الملقا', 'الروضة']
  it('joins all labels when they fit', () => {
    expect(splitOverflow(labels, true)).toEqual({ text: labels.join(JOIN), more: 0 })
  })
  it('shows the first two + «+n» when they do not fit', () => {
    expect(splitOverflow(labels, false)).toEqual({ text: 'العزيزية · النسيم', more: 2 })
  })
  it('never shows +0 (two labels just truncate)', () => {
    expect(splitOverflow(labels.slice(0, 2), false).more).toBe(0)
    expect(splitOverflow([], false)).toEqual({ text: '', more: 0 })
  })
  it('toggles keeping the options order', () => {
    const options = [{ value: 'a' }, { value: 'b' }, { value: 'c' }]
    expect(toggleValue(['c'], 'a', options)).toEqual(['a', 'c'])
    expect(toggleValue(['a', 'c'], 'a', options)).toEqual(['c'])
  })
})

describe('Date Field Display=Long', () => {
  it('Hijri: weekday + day + month + year + suffix', () => {
    expect(formatDateFieldLong('2026-11-25', 'hijri', 'ar')).toBe('الأربعاء 15 جمادى الآخرة 1448 هـ')
    expect(formatDateFieldLong('2026-11-25', 'hijri', 'en')).toBe('Wednesday 15 Jumada II 1448 AH')
  })
  it('Gregorian: Arabic gets « م», English no suffix', () => {
    expect(formatDateFieldLong('2026-11-26', 'gregorian', 'en')).toBe('Thursday 26 November 2026')
    expect(formatDateFieldLong('2026-11-26', 'gregorian', 'ar')).toBe('الخميس 26 نوفمبر 2026 م')
  })
})

describe('Photo strip', () => {
  it('wraps 6 per row at 768 and 4 at 390', () => {
    expect(photosPerRow(1440, 8)).toBe(8)
    expect(photosPerRow(768)).toBe(6)
    expect(photosPerRow(390)).toBe(4)
  })
})
