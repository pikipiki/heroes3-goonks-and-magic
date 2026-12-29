import { expect, it } from 'vitest'
import { factionArt, factionArtPaths } from '../../web/faction-art.mjs'

const theme = './web/h3-theme'

it.each([
  [
    'a town',
    { id: 0, key: 'core:castle' },
    [`${theme}/lobby/castle.webp`, './web/town/castle/structures/castle.webp'],
  ],
  [
    'Goonkville',
    { id: 9, key: 'goonk:goonk' },
    [`${theme}/lobby/goonk.webp`, `${theme}/lobby/goonk-castle.webp`],
  ],
  [
    'a random town',
    { id: '-1' },
    [`${theme}/stone.png`, `${theme}/random-castle.svg`],
  ],
  [
    'an unknown town',
    undefined,
    [`${theme}/stone.png`, `${theme}/town-fort.png`],
  ],
])('names the artwork of %s', (label, faction, paths) => {
  expect(factionArtPaths(faction)).toEqual(paths)
})

it('leaves out the pictures that failed to load', () => {
  const faction = { id: 0, key: 'castle' }
  const [backdrop, crest] = factionArtPaths(faction)

  expect(factionArt(faction)).toContain(backdrop)
  expect(factionArt(faction, new Set([backdrop]))).not.toContain(backdrop)
  expect(factionArt(faction, new Set([backdrop, crest]))).toBe(
    '<figure class="lobby-faction-art"></figure>',
  )
})
