import { execFileSync } from 'node:child_process'
import filesystem from 'node:fs'
import path from 'node:path'

const EXECUTABLE_MODE = 0o755
const INSTALL_SIGNATURE = '# Installed by scripts/install-ui-hook.mjs;'
const INSTALL_SUCCESS =
  'Pre-commit checks for handover, UI, ESLint and Prettier installed; existing Graphify hooks preserved.'
const HOOKS_DIRECTORY = execFileSync(
  'git',
  ['rev-parse', '--git-path', 'hooks'],
  {
    encoding: 'utf8',
  },
).trim()
const TARGET_PATH = path.join(HOOKS_DIRECTORY, 'pre-commit')
const SOURCE_TEXT = filesystem.readFileSync('.githooks/pre-commit', 'utf8')
const INSTALLED_TEXT = filesystem.existsSync(TARGET_PATH)
  ? filesystem.readFileSync(TARGET_PATH, 'utf8')
  : ''

if (
  filesystem.existsSync(TARGET_PATH) &&
  !INSTALLED_TEXT.includes(INSTALL_SIGNATURE)
) {
  const backupPath = `${TARGET_PATH}.before-ui`
  if (filesystem.existsSync(backupPath)) {
    throw new Error(
      'Existing UI hook backup must be reviewed before installation',
    )
  }

  filesystem.copyFileSync(TARGET_PATH, backupPath)
  filesystem.chmodSync(backupPath, EXECUTABLE_MODE)
}

filesystem.mkdirSync(HOOKS_DIRECTORY, { recursive: true })
filesystem.writeFileSync(TARGET_PATH, SOURCE_TEXT)
filesystem.chmodSync(TARGET_PATH, EXECUTABLE_MODE)
console.log(INSTALL_SUCCESS)
