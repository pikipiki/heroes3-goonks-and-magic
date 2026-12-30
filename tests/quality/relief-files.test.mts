import { expect, it } from 'vitest'

import { isReliefFile } from '../../scripts/relief-files.mjs'

it.each(['web/relief/graphics/renderer.mjs', 'web/relief/castle.webp'])(
  'keeps %s out of the files installed for every player',
  (servedFile) => {
    expect(isReliefFile(servedFile)).toBe(true)
  },
)

it.each([
  'web/relief-preferences.mjs',
  'web/town/relief/castle.webp',
  'web/mobile.mjs',
  'index.html',
])('still installs %s for every player', (servedFile) => {
  expect(isReliefFile(servedFile)).toBe(false)
})
