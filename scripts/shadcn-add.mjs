// Usage: node scripts/shadcn-add.mjs dialog sheet ...
// Runs the shadcn CLI (JS, rtl) and repairs its known JS-transform bug (`from "cn"`),
// and swaps lucide-react imports for a TODO marker (the DS uses Iconsax via @/components/icons).
import { execSync } from 'node:child_process'
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const names = process.argv.slice(2)
if (!names.length) { console.error('give component names'); process.exit(1) }
execSync(`npx --yes shadcn@latest add ${names.join(' ')} --yes --overwrite`, { stdio: 'inherit' })

const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p] })
for (const file of [...walk('src/components'), ...walk('src/hooks').filter(Boolean)].filter((f) => /\.jsx?$/.test(f))) {
  let s = readFileSync(file, 'utf8')
  const o = s
  s = s.replace(/from "cn"/g, 'from "@/lib/utils"')
  if (/from "lucide-react"/.test(s) && !s.includes('TODO(icons)')) s = '// TODO(icons): replace lucide-react with <Icon name> from @/components/icons\n' + s
  if (s !== o) { writeFileSync(file, s); console.log('fixed', file) }
}
