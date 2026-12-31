import { join, relative } from 'node:path'
import { browserScript } from '../../work/browser-tests/retry-browser-crash.mts'

const PACKAGED = 'tests/quality/packaged-checks.sh'
const LAUNCH =
  'node work/browser-tests/retry-browser-crash.mts "work/browser-tests/$script.mjs"'
const CALL_LIST =
  'browser_check "$(basename "$list" .txt)" "$check_name" "$script"'
const PART = 'bash ' + PACKAGED + ' "$1"'
const SHELL_COMMENT = /^\s*#.*$/gmu

export function resolveEngineList(root: string, lists: string): string {
  function engineFile(match: string, script: string): string {
    const entry = browserScript(
      join(root, 'work/browser-tests', script + '.mjs'),
    )
    const file = relative(root, entry).replaceAll('\\', '/')

    return `|${file}|`
  }

  return lists.replaceAll(/\|([\w-]+-e2e)\|/gu, engineFile)
}

export function engineEntries(
  enginePath: string,
  read: (path: string) => string,
  lists: string,
): string {
  const commands = read(enginePath).replaceAll(SHELL_COMMENT, '')
  const runner = read(PACKAGED).replaceAll(SHELL_COMMENT, '')
  const hasLauncher = runner.includes(CALL_LIST) && runner.includes(LAUNCH)
  if (!commands.includes(PART) || !hasLauncher) {
    return ''
  }

  return lists
}
