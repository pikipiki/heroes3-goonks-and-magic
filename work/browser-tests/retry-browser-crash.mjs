import { spawnSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const migratedFixtures = new URL(
  './register-migrated-fixtures.mts',
  import.meta.url,
)

export const browserCrash =
  /Target page, context or browser has been closed|Target crashed|Browser has been disconnected/

export function browserScript(script) {
  const typed = script.replace(/\.mjs$/u, '.mts')
  const hasLegacy = typed === script || existsSync(script)

  const useTyped = !hasLegacy && existsSync(typed)

  return useTyped ? typed : script
}

export function runWithBrowserRetry(script, args = [], spawn = spawnSync) {
  const entry = browserScript(script)
  const environment = { ...process.env }
  if (existsSync(migratedFixtures)) {
    const importFixtures = `--import=${migratedFixtures.href}`
    const inheritedOptions = environment.NODE_OPTIONS
    environment.NODE_OPTIONS = inheritedOptions
      ? `${inheritedOptions} ${importFixtures}`
      : importFixtures
  }

  for (const attempt of [1, 2]) {
    const result = spawn(process.execPath, [entry, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'inherit', 'pipe'],
      env: environment,
    })
    if (result.stderr) process.stderr.write(result.stderr)
    if (result.status === 0) return 0
    if (attempt === 1 && browserCrash.test(result.stderr ?? '')) {
      console.warn(
        `::warning::The browser closed during ${script}. Running it once more.`,
      )
      continue
    }
    return result.status ?? 1
  }
}

const entryPath = process.argv[1]
const hasEntry = entryPath && existsSync(entryPath)
if (hasEntry && realpathSync(entryPath) === fileURLToPath(import.meta.url)) {
  const [script, ...args] = process.argv.slice(2)
  process.exitCode = runWithBrowserRetry(script, args)
}
