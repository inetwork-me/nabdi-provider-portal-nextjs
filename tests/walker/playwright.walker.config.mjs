import { defineConfig } from '@playwright/test'

// V1.4 tour walker: every tour walked like a user would, to its done card. Its own config (not part of the e2e run).
//   Pages build: npm run build:pages && npm run serve:pages  →  WALK_BASE=http://localhost:3401/nabdi-provider-portal-nextjs (default)
//   dev server:  npm run dev  →  WALK_BASE=http://localhost:3400
// Filters: WALK_ONLY=key,key · WALK_GROUP=bookings (a tour-flows-all group, or 'core') · WALK_LOCALE=ar|en ·
//          WALK_ROLES=all (every role of the tour; default = its first role) · WALK_VIEWPORT=768 · WALK_WORKERS=3 · WALK_OUT
export default defineConfig({
  testDir: '.',
  testMatch: /tour-walker\.spec\.mjs/,
  outputDir: process.env.WALK_OUT ?? '../../test-results/walker',
  timeout: 180000,
  fullyParallel: true,
  workers: Number(process.env.WALK_WORKERS ?? 3),
  reporter: [['line']],
  projects: [{ name: 'walk', use: { viewport: { width: Number(process.env.WALK_VIEWPORT ?? 1440), height: 900 } } }],
})
