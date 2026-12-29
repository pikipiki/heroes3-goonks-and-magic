import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { expect, test } from 'vitest'

import { portableTypeDiagnostic } from './type-diagnostic-paths.mts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))

test('preserves a diagnostic and its relative repository path', () => {
  const source = resolve(ROOT, 'web/mobile.mjs')
  const error = `tests/mobile.test.mts(4,8): TS2307: Cannot find module '${source}'.`

  expect(portableTypeDiagnostic(error)).toBe(
    "tests/mobile.test.mts(4,8): TS2307: Cannot find module './web/mobile.mjs'.",
  )
})

test('keeps the package identity from a quoted dependency path', () => {
  const signature =
    'import("/private/tmp/package cache/node_modules/.pnpm/react@19/node_modules/@types/react/index").ReactNode'

  expect(portableTypeDiagnostic(signature)).toBe(
    'import("@types/react/index").ReactNode',
  )
})

test('preserves only the basename of a quoted local path', () => {
  expect(
    portableTypeDiagnostic(
      "Cannot read '/Users/example/local fixture/config.ts'",
    ),
  ).toBe("Cannot read '<local>/config.ts'")
})
