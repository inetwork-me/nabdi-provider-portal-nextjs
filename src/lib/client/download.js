'use client'

import { STATIC_EXPORT } from '@/lib/demo'

/**
 * Start a file download from a same-site GET route (the CSV exports). The server build lets the browser open the
 * URL (the route answers with Content-Disposition). The static GitHub Pages build has no server at that URL: the file
 * is fetched (src/lib/static/runtime.jsx answers it in the browser) and saved from a blob.
 */
export function downloadHref(href) {
  if (!STATIC_EXPORT) {
    const a = document.createElement('a')
    a.href = href
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    return
  }
  fetch(href)
    .then(async (res) => {
      if (!res.ok) return
      const blob = await res.blob()
      const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'nabdi-export.csv'
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = decodeURIComponent(name)
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    })
    .catch(() => {})
}
