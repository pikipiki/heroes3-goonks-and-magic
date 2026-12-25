import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  actionsOf,
  castle,
  guard,
  hero,
  startAdventure,
} from './native-battle-steps.mjs'
import { mapName, openNativeGame } from './native-game.mjs'

const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const mainMenu = ['New adventure', 'Load game', 'Campaign mode']
const changes = {
  goonkTown: castle,
  goonkHero: hero([['archangel', 1]]),
  trainingGuard: guard(50),
}
const expected = { players: 3, size: 72, levels: 2 }
const button = (page, name) => page.getByRole('button', { name, exact: true })
const ownCastle = (page) =>
  page.getByRole('button', { name: /^Starting faction/ }).first()

async function select(choice) {
  await choice.tap()
  await expect(choice).toBeChecked()
}

async function leaveGame(game) {
  const { page } = game
  await button(page, 'Game menu').tap()
  await button(page, 'New game').tap()
  await button(page, 'Return to main menu').tap()
  await game.reach('The main menu', ({ mode }) => mode === 'menu')
  await page
    .getByRole('dialog', { name: 'New game' })
    .waitFor({ state: 'hidden' })
  for (const name of mainMenu) await button(page, name).waitFor()
}

async function checkAutosave(game) {
  const { page } = game
  await button(page, 'Load game').tap()
  await game.reach('The saved games', ({ mode, maps }) =>
    Boolean(mode === 'load' && maps?.length),
  )
  await page
    .getByRole('button', { name: new RegExp(`${mapName} · Goonk-auto`) })
    .waitFor()
  await button(page, 'Close').tap()
}

async function openLobby(game) {
  await button(game.page, 'New adventure').tap()
  return game.reach(
    'The lobby',
    ({ mode, lobbyReady, factions }) =>
      mode === 'lobby' && lobbyReady && factions?.length > 2,
  )
}

async function chooseEveryCastle(game) {
  const { page } = game
  const { factions } = game.state()
  const picker = page.getByRole('dialog', { name: 'Your castle' })
  await ownCastle(page).tap()
  const labels = await picker
    .getByRole('group', { name: 'Your castle' })
    .getByRole('button')
    .allInnerTexts()
  const names = labels.map((label) => label.replace('✓', '').trim())
  await button(picker, 'Back').tap()
  await picker.waitFor({ state: 'hidden' })
  assert.equal(names.length, factions.length + 1, 'Random and every castle')
  const chosen = new Set()
  for (const name of names) {
    const wanted = factions.find((faction) => faction.name === name)?.id ?? -1
    await ownCastle(page).tap()
    await button(picker, name).tap()
    await expect(ownCastle(page)).toContainText(name)
    await game.reach(
      `The engine takes ${name}`,
      ({ selectedFaction }) => selectedFaction === wanted,
    )
    chosen.add(wanted)
  }
  assert.equal(chosen.size, names.length, 'Every castle is different')
}

async function chooseDifficulty(game) {
  await select(game.page.getByRole('radio', { name: 'Hard' }))
  await game.reach('Hard difficulty', ({ difficulty }) => difficulty === 2)
}

async function searchMap(game) {
  const { page } = game
  const { selectedMap } = game.state()
  await page.getByRole('button', { name: /Browse maps/ }).tap()
  const picker = page.getByRole('dialog')
  await picker.getByRole('searchbox').fill(selectedMap)
  await picker.getByRole('button', { name: selectedMap }).first().waitFor()
  assert.equal(await picker.getByText(mapName).count(), 0, 'The search filters')
  await button(picker, 'Back').tap()
  await picker.waitFor({ state: 'hidden' })
}

async function playRandomMap(game) {
  const { page } = game
  await button(page, 'Random map generator').tap()
  const generator = page.getByRole('region', { name: 'Random map generator' })
  await button(generator, 'Increase Players on the new map').tap()
  await select(generator.getByRole('radio', { name: 'Medium' }))
  await select(generator.getByRole('checkbox', { name: 'Underground level' }))
  await button(generator, 'Generate and start').tap()
  await game.reach(
    'The generated map',
    ({ customMap, customMapOptions: options }) =>
      customMap &&
      Object.keys(expected).every((key) => options?.[key] === expected[key]),
  )
  await game.reach('Its first day', ({ mode, turn }) => mode === 'map' && turn)
  await actionsOf(page).waitFor()
}

async function play(kind, viewport) {
  const game = await openNativeGame(kind, { viewport, changes })
  const loads = []
  game.page.on('load', () => loads.push(game.page.url()))
  try {
    await startAdventure(game)
    await leaveGame(game)
    await checkAutosave(game)
    await openLobby(game)
    await chooseEveryCastle(game)
    await chooseDifficulty(game)
    await searchMap(game)
    await playRandomMap(game)
    assert.deepEqual(loads, [], 'The page never reloads')
    game.finish()
  } finally {
    await game.close()
  }
}

for (const kind of ['chromium', 'webkit']) {
  for (const viewport of [portrait, landscape]) await play(kind, viewport)
  console.log('PASS', kind, 'a second adventure in the same session')
}
