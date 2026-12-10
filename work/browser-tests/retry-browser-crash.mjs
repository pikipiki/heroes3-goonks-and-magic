import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const browserCrash =
  /Target page, context or browser has been closed|Target crashed|Browser has been disconnected/

export function runWithBrowserRetry(script, args = [], spawn = spawnSync) {
  for (const attempt of [1, 2]) {
    const result = spawn(process.execPath, [script, ...args], {
      encoding: 'utf8',
      stdio: ['ignore', 'inherit', 'pipe'],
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

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [script, ...args] = process.argv.slice(2)
  process.exitCode = runWithBrowserRetry(script, args)
}
