import { spawnSync } from 'node:child_process'
import { readdirSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const browserClosed =
  /^(?:page|locator|browserContext|browserType)\.[^:]+: (?:Target page, context or browser has been closed|Target crashed)[ \t]*$/m
const screenshotFrozen =
  /^page\.screenshot: Timeout \d+ms exceeded\.\nCall log:\n(?:[ \t]+- .*\n)*[ \t]+- fonts loaded[ \t]*$/m

export function runScreenCapture(
  runner: string,
  {
    cwd,
    env,
    label,
    destination,
  }: {
    cwd: string
    env: NodeJS.ProcessEnv
    label: string
    destination: string
  },
): void {
  const existingFiles = new Set(readdirSync(destination))
  for (const attempt of [1, 2]) {
    const result = spawnSync(process.execPath, [runner], {
      cwd,
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'inherit', 'pipe'],
    })
    if (result.stderr) process.stderr.write(result.stderr)
    if (result.error) throw result.error
    if (result.status === 0) return
    if (
      attempt === 1 &&
      result.status === 1 &&
      (browserClosed.test(result.stderr) ||
        screenshotFrozen.test(result.stderr))
    ) {
      console.warn(
        `Browser stopped responding during ${label}. Retrying the capture once.`,
      )
      for (const file of readdirSync(destination)) {
        if (!existingFiles.has(file)) unlinkSync(join(destination, file))
      }
      continue
    }
    throw new Error(
      `Screen capture failed for ${label} in ${destination} (${result.signal ?? `exit ${result.status}`}).`,
    )
  }
}
