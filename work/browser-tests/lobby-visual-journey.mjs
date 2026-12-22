import assert from 'node:assert/strict'
import {
  eventually,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

export const portrait = { width: 390, height: 844 }
export const sizes = [
  portrait,
  { width: 844, height: 390 },
  { width: 320, height: 740 },
  { width: 568, height: 320 },
]
const names = [
  'Castle',
  'Rampart',
  'Tower',
  'Inferno',
  'Necropolis',
  'Dungeon',
  'Stronghold',
  'Fortress',
  'Conflux',
  'Goonk Castle',
]
const factions = names.map((name, index) => ({
  id: index,
  key: index === 9 ? 'goonk:goonk' : 'core:' + name.toLowerCase(),
  name,
}))
export const players = [
  { color: 0, name: 'Player 1', faction: 9, factions },
  { color: 1, name: 'Computer', faction: 5, factions },
]
export const lobby = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: '',
  difficulty: 1,
  selectedFaction: -1,
  allowRandomFaction: true,
  factions: factions.filter(({ name }) => name !== 'Dungeon'),
  maps: [
    {
      index: 0,
      name: 'The King and Queen',
      width: 144,
      height: 144,
      players: 5,
      castleChoice: true,
    },
    {
      index: 1,
      name: 'The River of Dreams',
      width: 72,
      height: 108,
      players: 2,
    },
  ],
  players,
}
export const decorative = { includeHidden: true }

export async function openLobby(browser, language, prepare = () => {}) {
  const context = await browser.newContext({
    viewport: portrait,
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  const page = await context.newPage()
  await page.addInitScript(() =>
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
  )
  const bridge = await openEngineBridge(page)
  await prepare(page)
  const castles = page.getByRole('button', {
    name: /Choose castle|Choisir le château/,
  })
  const picker = page.getByRole('dialog')
  const journey = {
    page,
    bridge,
    picker,
    start: page.getByRole('button', {
      name: /^(Start adventure|Commencer l’aventure)$/,
    }),
    maps: page.getByRole('button', { name: /Browse maps|Parcourir/ }),
    own: castles.nth(0),
    player: (index) => castles.nth(index + 1),
    choose: async (opener, option) => {
      await opener.tap()
      await picker.getByRole('button', { name: option }).tap()
      await picker.waitFor({ state: 'hidden' })
    },
    closePicker: async () => {
      await picker.getByRole('button', { name: 'Close', exact: true }).tap()
      await picker.waitFor({ state: 'hidden' })
    },
  }
  return journey
}

export const artwork = (button) =>
  button.getByRole('figure').getByRole('presentation', decorative)

export async function waitForArtwork(button, source) {
  const sources = async () => {
    const images = await artwork(button).all()
    return Promise.all(images.map((image) => image.getAttribute('src')))
  }
  await eventually(
    sources,
    (found) => found.some((address) => address.endsWith(source)),
    'Castle artwork ' + source,
  )
}

export async function customise({ page }) {
  const summary = page.getByRole('button', { name: 'Random map generator' })
  if ((await summary.getAttribute('aria-expanded')) !== 'true')
    await summary.tap()
  const more = (label) =>
    page.getByRole('button', { name: 'Increase ' + label })
  await more('Players on the new map').tap()
  await more('Players on the new map').tap()
  await more('Human players on the new map').tap()
  await page
    .getByRole('radiogroup', { name: 'Map size' })
    .getByText('Large')
    .tap()
}

export async function checkCustomValues({ page }) {
  const counters = page
    .getByRole('region', { name: 'Random map generator' })
    .getByRole('status')
  assert.deepEqual(await counters.getByRole('strong').allTextContents(), [
    '4',
    '2',
  ])
  assert(await page.getByRole('radio', { name: 'Large' }).isChecked())
}
