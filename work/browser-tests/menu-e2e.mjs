import assert from 'node:assert/strict'
import { startAdventure } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'

const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const desktop = { width: 1024, height: 768 }
const gold = 6
const wood = 0
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const silent = ({ audioMuted, soundVolume, musicVolume }) =>
  audioMuted && soundVolume === 0 && musicVolume === 0
const audible = ({ audioMuted, soundVolume, musicVolume }) =>
  audioMuted === false && soundVolume > 0 && musicVolume > 0

async function openSection({ page }, section) {
  await button(page, 'Game menu').tap()
  await button(page.getByRole('dialog'), section).tap()
  const dialog = page.getByRole('dialog', { name: section })
  await dialog.waitFor()
  return dialog
}

async function closeMenu(dialog) {
  await button(dialog, 'Close').tap()
  await dialog.waitFor({ state: 'hidden' })
}

async function toggleSound(game, label, accepted) {
  const settings = await openSection(game, 'Settings')
  await settings.getByRole('switch', { name: 'Sound', exact: true }).tap()
  const state = await game.reach(label, accepted)
  await closeMenu(settings)
  return state
}

async function checkSound(game) {
  const before = await game.reach('Audible game', audible)
  await toggleSound(game, 'Silence', silent)
  await game.reload()
  await game.reach('Silence after a reload', silent)
  const after = await toggleSound(game, 'Sound again', audible)
  assert.equal(after.soundVolume, before.soundVolume)
  assert.equal(after.musicVolume, before.musicVolume)
}

async function checkLockedCodes(game) {
  const cheats = await openSection(game, 'Cheat codes')
  const codes = await cheats.getByRole('button', { name: /^Apply/u }).all()
  assert.equal(codes.length, 8)
  for (const code of codes) assert(await code.isDisabled(), 'No game to change')
  await closeMenu(cheats)
}

const applyCode = (cheats, title) => button(cheats, 'Apply : ' + title).tap()

async function checkCodes(game) {
  const { resources } = game.state()
  const cheats = await openSection(game, 'Cheat codes')
  await applyCode(cheats, 'Gold and resources')
  const richer = await game.reach(
    'More gold',
    (state) => state.resources[gold] === resources[gold] + 100_000,
  )
  assert.equal(richer.resources[wood], resources[wood] + 100)
  await applyCode(cheats, 'Unlimited movement')
  await game.reach('Free movement', ({ movement }) => movement >= 1_000_000)
  await cheats
    .getByRole('button', { name: 'Apply : Maximum morale' })
    .scrollIntoViewIfNeeded()
  await closeMenu(cheats)
}

const built = ({ buildings }) => buildings.filter((entry) => entry.built).length

async function checkTownCode(game) {
  await game.page
    .getByRole('navigation', { name: 'Game actions' })
    .getByRole('button', { name: 'More actions' })
    .tap()
  await game.page.getByRole('menuitem', { name: 'Towns', exact: true }).tap()
  const before = built(
    await game.reach('The town', ({ mode }) => mode === 'town'),
  )
  await game.page.setViewportSize(landscape)
  const cheats = await openSection(game, 'Cheat codes')
  await applyCode(cheats, 'Build all town structures')
  await game.reach('A whole town', (state) => built(state) > before + 10)
  await closeMenu(cheats)
}

async function checkDesktop(game) {
  const { page } = game
  await page.setViewportSize(desktop)
  await page.goto(new URL('?mobile=0', page.url()).href)
  await page.getByText('Game loaded — ready to play').waitFor()
  await toggleSound(game, 'Desktop silence', silent)
  await toggleSound(game, 'Desktop sound', audible)
}

for (const kind of ['chromium', 'webkit']) {
  const game = await openNativeGame(kind, { viewport: portrait, changes: {} })
  try {
    await checkLockedCodes(game)
    await checkSound(game)
    await startAdventure(game)
    await checkCodes(game)
    await checkTownCode(game)
    await checkDesktop(game)
    game.finish()
    console.log('PASS', kind, 'sound kept, cheat codes applied, desktop menu')
  } finally {
    await game.close()
  }
}
