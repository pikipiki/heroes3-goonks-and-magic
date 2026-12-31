import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { fitNativeBattle } from '../../generated/web/battle-scene.mjs'
import {
  castle,
  guard,
  hero,
  meetGuard,
  startAdventure,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'

import type { Locator, Page } from 'playwright-core'
import type {
  BattleCell,
  BattlePoint,
} from '../../src/browser/battle-state.mjs'
import type {
  SettingsGame,
  SettingsState,
} from './play-settings-native-e2e.types.mjs'

const landscape = { width: 844, height: 390 }
const changes = {
  goonkTown: castle,
  goonkHero: hero([['archangel', 1]]),
  trainingGuard: guard(50),
}
const button: (scope: Locator | Page, name: string) => Locator = (
  scope,
  name,
) => scope.getByRole('button', { name, exact: true })
const fastAndHidden: (state: SettingsState) => boolean = ({ mapSettings }) =>
  mapSettings?.moveTime === 100 && mapSettings.enemyMoveTime === -1

async function openSettings({ page }: SettingsGame): Promise<Locator> {
  await button(page, 'Game menu').tap()
  await button(page.getByRole('dialog'), 'Settings').tap()
  const settings = page.getByRole('dialog', { name: 'Settings' })
  await settings.waitFor()
  return settings
}

async function closeSettings(settings: Locator): Promise<void> {
  await button(settings, 'Close').tap()
  await settings.waitFor({ state: 'hidden' })
}

const toggle: (settings: Locator, name: string) => Locator = (settings, name) =>
  settings.getByLabel(name, { exact: true })

async function changeSettings(game: SettingsGame): Promise<void> {
  const { page } = game
  const before = await game.reach('The engine settings', ({ mapSettings }) =>
    Number.isFinite(mapSettings?.moveTime),
  )
  assert(!fastAndHidden(before), 'The game starts with other settings')
  const settings = await openSettings(game)
  await settings.getByRole('combobox', { name: 'Hero movement speed' }).tap()
  await page.getByRole('option', { name: 'Fast', exact: true }).tap()
  await game.reach(
    'A faster hero',
    ({ mapSettings }) => mapSettings.moveTime === 100,
  )
  await toggle(settings, 'Hide enemy movement').tap()
  await game.reach('Hidden enemy moves', fastAndHidden)
  await toggle(settings, 'One-click troop movement').tap()
  await expect(toggle(settings, 'One-click troop movement')).toBeChecked()
  await closeSettings(settings)
}

async function checkKept(game: SettingsGame): Promise<void> {
  await game.reload()
  await game.reach('The settings after a reload', fastAndHidden)
  const settings = await openSettings(game)
  for (const name of ['Hide enemy movement', 'One-click troop movement'])
    await expect(toggle(settings, name)).toBeChecked()
  await closeSettings(settings)
}

function freeCell({ battleCells, battleUnits }: SettingsState): BattleCell {
  if (battleCells === undefined) {
    throw new Error('Missing battle cells')
  }

  if (battleUnits === undefined) {
    throw new Error('Missing battle units')
  }

  const occupied = new Set(battleUnits.flatMap((unit) => unit.occupied))
  const away: (cell: BattlePoint, unit: BattlePoint) => boolean = (
    cell,
    unit,
  ) => Math.abs(cell.x - unit.x) > 66 || Math.abs(cell.y - unit.y) > 114
  const cell = battleCells.find(
    (entry) =>
      entry.reachable &&
      !occupied.has(entry.hex) &&
      battleUnits.every((unit) => away(entry, unit)),
  )
  assert(cell, 'A free reachable cell stands away from the troops')
  return cell
}

async function moveWithOneTouch(game: SettingsGame): Promise<void> {
  const { page } = game
  await meetGuard(game)
  await game.settle()
  const state = game.state()
  const cell = freeCell(state)
  const scene = await page.getByRole('main').boundingBox()
  if (scene === null) {
    throw new Error('Missing battle scene')
  }

  const layout = fitNativeBattle(
    scene.width,
    scene.height,
    state.focus,
    'whole',
  )
  await page.touchscreen.tap(
    scene.x + layout.dx + (cell.x - layout.x) * layout.scale,
    scene.y + layout.dy + (cell.y - layout.y) * layout.scale,
  )
  await game.reach('The troop on its cell', ({ battleUnits }) =>
    battleUnits?.some(
      ({ stackId, occupied }) =>
        stackId === state.activeStack && occupied.includes(cell.hex),
    ),
  )
}

for (const kind of ['chromium', 'webkit']) {
  const game: SettingsGame = await openNativeGame(kind, {
    viewport: landscape,
    changes,
  })
  try {
    await changeSettings(game)
    await checkKept(game)
    await startAdventure(game)
    await moveWithOneTouch(game)
    game.finish()
    console.log('PASS', kind, 'movement and combat settings reach the engine')
  } finally {
    await game.close()
  }
}
