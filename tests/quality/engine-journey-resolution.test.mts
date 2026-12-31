import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import {
  calledControls,
  repositoryContext,
} from './player-journeys-fixtures.mjs'

const CONTEXT = repositoryContext(
  fileURLToPath(new URL('../..', import.meta.url)),
)
const COMMAND = 'bash tests/quality/engine-journeys.sh services-2'
const MENU = 'work/browser-tests/game-menu-dialog-native-e2e.mts'

it('requires a listed engine entry and a runner that can execute its TypeScript source', () => {
  const calls = calledControls(COMMAND, CONTEXT)

  expect(calls(MENU)).toBe(true)
  expect(calls('work/browser-tests/absent-native-e2e.mts')).toBe(false)
})

it.each([
  'retry-browser-crash.mts',
  'bash tests/quality/packaged-checks.sh "$1"',
  'browser_check "$(basename',
])('rejects a broken engine launch without %s', (step) => {
  function read(path: string): string {
    return CONTEXT.read(path).replaceAll(step, '')
  }

  const calls = calledControls(COMMAND, { ...CONTEXT, read })

  expect(calls(MENU)).toBe(false)
})
