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

const PNG_IMPORT =
  "import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'"
const TURN_IMPORT = "import { waitForMap } from './wog-four-lots-turns.mjs'"
const PAGE = "import type { Page } from 'playwright'; declare const page: Page"
const PNG_READ = 'const image = PNG.sync.read(Buffer.alloc(0))'
const VALID_ACTIONS = 'await waitForMap(page); await waitForMap(page, 1000)'
const INVALID_ACTION = "await waitForMap(page, 'invalid')"

test('types screenshot pixels and the optional map timeout without accepting invalid calls', () => {
  const common = [PNG_IMPORT, TURN_IMPORT, PAGE, PNG_READ]
  const valid = [...common, VALID_ACTIONS, 'const width: number = image.width']
  const invalid = [...common, INVALID_ACTION, 'image.unknownChannel()']

  const diagnostics = checkVirtualTypescript(
    new Map([
      [VALID_PROBE, valid.join('\n')],
      [INVALID_PROBE, invalid.join('\n')],
    ]),
  )

  expect(diagnostics.get(VALID_PROBE)).toBeUndefined()
  expect(diagnostics.get(INVALID_PROBE)).toEqual([
    expect.stringMatching(/TS2345.*number/u),
    expect.stringMatching(/TS2339.*unknownChannel/u),
  ])
})
