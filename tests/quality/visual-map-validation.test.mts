import { expect, test } from 'vitest'

import { stylesheetImpact } from './visual/css-impact.mts'
import { openDependencyMap } from './visual/dependency-map.mts'

test('falls back to all dependents when either stylesheet is missing', () => {
  expect(stylesheetImpact(undefined, '', [])).toBeNull()
  expect(stylesheetImpact(null, '', [])).toBeNull()
  expect(stylesheetImpact('', undefined, [])).toBeNull()
})

test('refuses missing dictionary entries before using the dependency map', () => {
  const dictionary = { files: [], tokens: [] }
  const header = { version: 1, inventory: {}, dictionary }
  const missingFile = { files: [0], tokens: [], variants: 1 }
  const missingToken = { files: [], tokens: [0], variants: 1 }
  const first = { ...header, screens: { panel: missingFile } }
  const second = { ...header, screens: { panel: missingToken } }

  expect(() => openDependencyMap(first)).toThrow('Missing file')
  expect(() => openDependencyMap(second)).toThrow('Missing token')
})
