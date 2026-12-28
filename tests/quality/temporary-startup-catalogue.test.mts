import { expect, it } from 'vitest'
import { emitTemporaryStartupCatalogue } from '../../scripts/temporary-startup-catalogue.mjs'

it('keeps the read order, offsets and duplicate paths in each phase', () => {
  const startupReads = [
    ['first.dat', 20],
    ['first.dat', 0],
  ]
  const gameplayReads = [['later.dat', 60]]

  const emitted = emitTemporaryStartupCatalogue({ startupReads, gameplayReads })

  expect(emitted).toBe(
    'export default [["first.dat",20],["first.dat",0]];\nexport const gameplayReads = [["later.dat",60]];\n',
  )
})

it.each([
  null,
  {},
  { startupReads: [], gameplayReads: 1 },
  { startupReads: [['path']], gameplayReads: [] },
  { startupReads: [[1, 0]], gameplayReads: [] },
  { startupReads: [['', 0]], gameplayReads: [] },
  { startupReads: [['asset', 'offset']], gameplayReads: [] },
  { startupReads: [['asset', -1]], gameplayReads: [] },
  { startupReads: [['asset', 0.5]], gameplayReads: [] },
])('rejects invalid catalogue input %j', (candidate) => {
  expect(() => emitTemporaryStartupCatalogue(candidate)).toThrow(
    'Temporary startup',
  )
})
