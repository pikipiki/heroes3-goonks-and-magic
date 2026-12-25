import { expect, it } from 'vitest'
import { mageGuildView } from './mageGuildView'
import type { MageGuildState } from '../browser/engine/mage-guild-schema.mjs'
import type { GuildShelf } from './mageGuildView.types'

const ARROW = {
  id: 15,
  name: '{Magic} Arrow',
  description: 'Deals {damage}',
  level: 1,
  x: 1,
  y: 2,
}

const HASTE = { id: 53, name: 'Haste', level: 1, x: 3, y: 4 }

const LIBRARY: MageGuildState = {
  town: 1,
  levels: 4,
  built: 2,
  spells: [ARROW, HASTE],
}

function pictureOf(spellId: number): string {
  return `${spellId}.png`
}

function shelfAt(
  level: number,
  spellId: number | null = null,
  guild = LIBRARY,
): GuildShelf {
  return mageGuildView({ guild, level, spellId, classic: false }, pictureOf)
    .shelf
}

it('describes the chosen spell in plain words', () => {
  expect(shelfAt(1)).toMatchObject({
    selected: {
      id: 15,
      name: 'Magic Arrow',
      description: 'Deals damage',
      picture: '15.png',
    },
    place: ARROW,
    canResearch: false,
  })
  expect(shelfAt(1, 53)).toMatchObject({
    selected: { id: 53, description: '' },
    place: HASTE,
  })
})

it('falls back to the first spell when the chosen one is gone', () => {
  expect(shelfAt(1, 99)).toMatchObject({ selected: { id: 15 } })
})

it('explains why a level has no spell', () => {
  expect(shelfAt(2)).toEqual({ kind: 'empty', reason: 'noSpells' })
  expect(shelfAt(4)).toEqual({ kind: 'empty', reason: 'notBuilt' })
  expect(shelfAt(5)).toEqual({ kind: 'empty', reason: 'unavailable' })
})

it('offers every spell at once when the engine groups them', () => {
  const allSpells = { x: 5, y: 6 }

  expect(shelfAt(1, null, { ...LIBRARY, allSpells })).toEqual({
    kind: 'all',
    place: allSpells,
  })
})

it('always offers one level', () => {
  const guild = { town: 1, levels: 0, built: 0 }

  expect(
    mageGuildView({ guild, level: 1, spellId: null, classic: false }, pictureOf)
      .levels,
  ).toEqual([1])
})
