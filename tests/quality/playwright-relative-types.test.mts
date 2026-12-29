import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

import { checkVirtualTypescript } from './plan-mechanical-typescript.mts'

const VALID_PROBE = fileURLToPath(
  new URL(
    '../../work/browser-tests/relative-playwright-probe.mts',
    import.meta.url,
  ),
)
const INVALID_PROBE = VALID_PROBE.replace('probe.mts', 'invalid-probe.mts')
const IMPORT =
  "import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'"
const VALID_CALL = "expect('value').toBe('value')"
const INVALID_CALL = 'expect(1).not.aMissingMatcher()'

test('resolves Playwright types for the existing browser fixture import', () => {
  const valid = [IMPORT, VALID_CALL].join('\n')
  const invalid = [IMPORT, INVALID_CALL].join('\n')

  const diagnostics = checkVirtualTypescript(
    new Map([
      [VALID_PROBE, valid],
      [INVALID_PROBE, invalid],
    ]),
  )

  expect([...diagnostics.keys()]).toEqual([INVALID_PROBE])
  expect(diagnostics.get(INVALID_PROBE)).toEqual([
    expect.stringMatching(/TS2339.*aMissingMatcher/u),
  ])
})
