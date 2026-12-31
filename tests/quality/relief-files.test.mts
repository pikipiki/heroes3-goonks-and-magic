import { readdirSync, readFileSync } from 'node:fs'

import { expect, it } from 'vitest'

import { isReliefFile } from '../../scripts/relief-files.mjs'

const SERVED_MODULES = new URL('../../generated/web/', import.meta.url)
const RELIEF_IMPORT = /from '(?:\.\.?\/)+relief\//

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

it('starts the game without any file of the 3D display', () => {
  const names = readdirSync(SERVED_MODULES, {
    encoding: 'utf8',
    recursive: true,
  })
  const installed = names.filter(
    (name) => name.endsWith('.mjs') && !isReliefFile(`web/${name}`),
  )
  const dependent = installed.filter((name) =>
    RELIEF_IMPORT.test(readFileSync(new URL(name, SERVED_MODULES), 'utf8')),
  )

  expect(installed).toContain('battle-relief.mjs')
  expect(dependent).toEqual([])
})
