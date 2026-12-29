import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

import { checkVirtualTypescript } from './plan-mechanical-typescript.mts'

const PROBE = fileURLToPath(
  new URL(
    '../../work/browser-tests/relative-playwright-probe.mts',
    import.meta.url,
  ),
)
const IMPORT =
  "import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'"
const VALID_CALL = "expect('value').toBe('value')"
const INVALID_CALL = 'expect(1).not.aMissingMatcher()'

test('resolves Playwright types for the existing browser fixture import', () => {
  const valid = [IMPORT, VALID_CALL].join('\n')
  const invalid = [IMPORT, INVALID_CALL].join('\n')

  const accepted = checkVirtualTypescript(new Map([[PROBE, valid]]))
  const rejected = checkVirtualTypescript(new Map([[PROBE, invalid]]))

  expect(accepted.size).toBe(0)
  expect(rejected.get(PROBE)).toEqual([
    expect.stringMatching(/TS2339.*aMissingMatcher/u),
  ])
})
