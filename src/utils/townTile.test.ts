import { expect, it } from 'vitest'
import { isTownReady, readTownTile, townPictures } from './townTile'

const CASTLE = { id: 0, name: 'Castle', key: 'core:castle' }
const BACKDROP = './web/h3-theme/lobby/castle.webp'
const CREST = './web/town/castle/structures/castle.webp'

it('lists the two pictures of each castle', () => {
  expect(townPictures([CASTLE, { id: -1, name: 'Random' }])).toEqual([
    BACKDROP,
    CREST,
    './web/h3-theme/stone.png',
    './web/h3-theme/random-castle.svg',
  ])
})

it('is ready once both pictures have an answer', () => {
  expect(isTownReady(CASTLE, new Map([[BACKDROP, true]]))).toBe(false)
  expect(
    isTownReady(
      CASTLE,
      new Map([
        [BACKDROP, true],
        [CREST, false],
      ]),
    ),
  ).toBe(true)
})

it('leaves out a missing picture', () => {
  expect(readTownTile(CASTLE, new Map([[CREST, false]]))).toEqual({
    id: 0,
    name: 'Castle',
    backdrop: BACKDROP,
    crest: null,
  })
})
