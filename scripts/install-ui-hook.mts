import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'

const hooks = execFileSync('git', ['rev-parse', '--git-path', 'hooks'], {
  encoding: 'utf8',
}).trim()
const target = path.join(hooks, 'pre-commit')
const source = fs.readFileSync('.githooks/pre-commit', 'utf8')
const signature = '# Installed by scripts/install-ui-hook.mjs;'
const installed = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : ''

if (fs.existsSync(target) && !installed.includes(signature)) {
  const backup = `${target}.before-ui`
  if (fs.existsSync(backup)) {
    throw new Error(
      'Existing UI hook backup must be reviewed before installation',
    )
  }
  fs.copyFileSync(target, backup)
  fs.chmodSync(backup, 0o755)
}

fs.mkdirSync(hooks, { recursive: true })
fs.writeFileSync(target, source)
fs.chmodSync(target, 0o755)
console.log(
  'Pre-commit checks for handover, UI, ESLint and Prettier installed; existing Graphify hooks preserved.',
)
