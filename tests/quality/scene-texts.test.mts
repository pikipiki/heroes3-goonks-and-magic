import { expect, it } from 'vitest'
import { sceneRegion } from '../../web/scene-region.mjs'
import { sceneHint, sceneTitle, turnCountdown } from '../../web/scene-texts.mjs'
import type { SceneHintOptions } from '../../web/scene-texts.mjs'

it.each([
  [{ mode: 'creature', creatureUnit: { name: 'Pikeman' } }, 'Pikeman'],
  [{ mode: 'creature', dialogTitle: 'Troop' }, 'Troop'],
  [{ mode: 'battle', autoCombat: true, heroName: 'Orrin' }, 'Autocombat'],
  [{ mode: 'battle', activeUnit: { name: 'Archer' } }, 'Archer'],
  [{ mode: 'recruit', recruitUnit: { name: 'Monk' } }, 'Recruter Monk'],
  [{ mode: 'recruit' }, 'Recruter '],
  [{ mode: 'town', townName: 'Rampart', heroName: 'Orrin' }, 'Rampart'],
  [{ mode: 'map', heroName: 'Orrin' }, 'Orrin'],
  [{ mode: 'lobby' }, 'Préparer la partie'],
  [{ mode: 'map' }, 'Heroes Goonk'],
])('names the screen %o', (state, title) => {
  expect(sceneTitle(state)).toBe(title)
})

const turn = { mode: 'map', turn: true }

it.each([
  [{ mode: 'town' }, /^Pinch to zoom/, /^Pince pour zoomer/],
  [{ mode: 'map' }, /^Enemy turn/, /^Tour adverse/],
  [{ ...turn, hasPath: true }, /^Path selected\./, /^Trajet choisi\./],
  [
    { ...turn, hasPath: true, pathTurns: 3 },
    /^Path selected · 3 day\(s\)\./,
    /^Trajet choisi · 3 jour\(s\)\./,
  ],
  [{ ...turn, exchangePartners: [1] }, /^Use Exchange/, /^Utilise Échanger/],
  [
    { ...turn, exchangePartners: [] },
    /^Tap a hex to move/,
    /^Touche une case pour y/,
  ],
])('explains %o in both languages', (state, english, french) => {
  const twoClicks = false

  expect(sceneHint(state, { language: 'en', twoClicks })).toMatch(english)
  expect(sceneHint(state, { language: 'fr', twoClicks })).toMatch(french)
})

it('explains the two presses only when the player chose them', () => {
  const options: SceneHintOptions = { language: 'en', twoClicks: true }

  expect(sceneHint(turn, options)).toMatch(/^Tap a hex to preview the path/)
})

it.each([
  [{ mode: 'town', turnRemainingMs: 5000 }, ''],
  [{ mode: 'map' }, ''],
  [{ mode: 'map', turnRemainingMs: 61_001 }, '1:02 · '],
  [{ mode: 'map', turnRemainingMs: -5 }, '0:00 · '],
])('counts the time left for %o', (state, text) => {
  expect(turnCountdown(state)).toBe(text)
})

const view = { x: 1, y: 2, w: 3, h: 4 }

it.each([
  [{ mode: 'map' }, { x: 6, y: 6, w: 598, h: 550 }],
  [{ mode: 'map', mapOverview: { view } }, view],
  [
    { mode: 'town', rect: view },
    { x: 0, y: 0, w: 800, h: 374 },
  ],
  [
    { mode: 'battle', rect: view },
    { x: 0, y: 0, w: 800, h: 555 },
  ],
  [{ mode: 'dialog', rect: view }, view],
  [
    { mode: 'dialog', rect: { ...view, w: 0 } },
    { x: 0, y: 0, w: 800, h: 600 },
  ],
  [{ mode: 'dialog' }, { x: 0, y: 0, w: 800, h: 600 }],
])('frames the scene of %o', (state, region) => {
  expect(sceneRegion(state)).toEqual(region)
})
