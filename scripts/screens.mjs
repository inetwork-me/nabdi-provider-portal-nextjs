// Headless screenshots: node scripts/screens.mjs /ds /ds/shell ...  (dev or prod server on :3400)
// Saves $OUT (default screenshots)/<route>__<locale>__<width>.png for ar/en at 1440 and 768 (full page).
import { chromium } from '@playwright/test'
import { mkdirSync } from 'node:fs'

// Git Bash rewrites '/ds' into 'C:/Program Files/Git/ds': undo that, and accept 'ds' without a slash.
const norm = (r) => '/' + r.replace(/\\/g, '/').replace(/^[A-Za-z]:\/.*?\/Git\//, '').replace(/^\/+/, '')
const routes = (process.argv.slice(2).length ? process.argv.slice(2) : ['/ds']).map(norm)
const widths = (process.env.WIDTHS || '1440,768').split(',').map(Number)
const locales = (process.env.LOCALES || 'ar,en').split(',')
const base = process.env.BASE || 'http://localhost:3400'
const OUT = process.env.OUT || 'screenshots'
mkdirSync(OUT, { recursive: true })
const browser = await chromium.launch()
for (const w of widths) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  for (const loc of locales) for (const r of routes) {
    const url = `${base}/${loc}${r}`
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    const name = `${OUT}/${(r.replace(/\//g, '_') || '_root').replace(/^_/, '')}__${loc}__${w}.png`
    await page.screenshot({ path: name, fullPage: true })
    console.log(name)
  }
  await page.close()
}
await browser.close()
