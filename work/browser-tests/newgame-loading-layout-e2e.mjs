import assert from 'node:assert/strict'
import {
  assertInside,
  colourSpread,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 430, height: 932 },
  { width: 716, height: 279 },
  { width: 932, height: 430 },
]
const words = {
  fr: {
    generator: 'Générateur de carte aléatoire',
    maps: 'Carte d’aventure',
    players: 'Joueurs sur la nouvelle carte',
    humans: 'Joueurs humains',
  },
  en: {
    generator: 'Random map generator',
    maps: 'Adventure map',
    players: 'Players on the new map',
    humans: 'Human players',
  },
}
const defaults = Array(28).fill(-1)
const unbreakable = 'Donaudampfschifffahrtselektrizitatenhauptbetriebswerkbau'
const lobby = {
  mode: 'lobby',
  sessionState: 3,
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'The King and Queen',
  selectedFaction: -1,
  difficulty: 1,
  maps: [
    {
      index: 0,
      name: 'The King and Queen',
      width: 144,
      height: 144,
      players: 2,
      castleChoice: true,
      path: 'MAPS/known',
    },
    {
      index: 1,
      name: 'Falasia - A Very Long Complete Map Name',
      width: 72,
      height: 72,
      players: 4,
      path: 'MAPS/long',
    },
    { index: 2, name: 'Short', width: 72, height: 72, players: 4 },
    { index: 3, name: unbreakable, width: 72, height: 72, players: 4 },
  ],
  players: [],
  factions: [],
  wogOptionsEditable: true,
  wogOptions: [1, 0, ...defaults],
}

async function openLobby(browser, language, viewport) {
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    serviceWorkers: 'block',
    storageState: savedLanguage(language),
  })
  const page = await context.newPage()
  const incidents = []
  const navigations = []
  page.on('crash', () => incidents.push('renderer crashed'))
  page.on('framenavigated', (frame) => navigations.push(frame.url()))
  await page.addInitScript(() =>
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
  )
  const bridge = await openEngineBridge(page)
  await bridge.replace({ mode: 'menu', sessionState: 0 })
  await bridge.clear()
  await bridge.replace(lobby)
  const finish = async () => {
    assert.deepEqual(bridge.errors, [])
    assert.deepEqual(incidents, [])
    assert.equal(navigations.length, 1, 'The document is never reloaded')
    await context.close()
  }
  return { page, bridge, viewport, text: words[language], finish }
}

async function openGenerator({ page, text }) {
  const summary = page.getByRole('button', { name: text.generator })
  await summary.waitFor()
  if ((await summary.getAttribute('aria-expanded')) !== 'true')
    await summary.tap()
  const generate = page.getByRole('button', {
    name: /^(Generate and start|Générer et commencer)$/,
  })
  await generate.waitFor()
  return generate
}

async function checkSetup({ page, text }) {
  const rules = await page.getByRole('button', { name: /WoG/ }).boundingBox()
  const generator = await page
    .getByRole('button', { name: text.generator })
    .boundingBox()
  assert(rules.y + rules.height <= generator.y, 'Generator is below WoG')
  const difficulty = page.getByRole('radiogroup').first()
  assert.equal(await difficulty.getByRole('radio').count(), 5)
  const icons = difficulty.getByAltText('', { exact: true })
  assert.equal(await icons.count(), 5)
  for (const icon of await icons.all()) {
    await icon.scrollIntoViewIfNeeded()
    assert(
      (await colourSpread(icon)) > 12,
      'Embedded difficulty icons are drawn',
    )
  }
}

async function checkMapNames({ page, text }) {
  await page.getByRole('button', { name: /The King and Queen/ }).tap()
  const picker = page.getByRole('dialog', { name: text.maps })
  const tile = picker.getByRole('button', { name: /Falasia/ })
  const title = tile.getByText(/^Falasia - A Very Long Complete/)
  await title.scrollIntoViewIfNeeded()
  assertInside(
    await title.boundingBox(),
    await tile.boundingBox(),
    'Full map title stays inside the tile',
  )
  const height = async (name) =>
    (await picker.getByText(name).boundingBox()).height
  const line = await height('Short')
  assert(
    (await title.boundingBox()).height >= line * 2 - 1,
    'Long map titles wrap between words',
  )
  assert.equal(
    await height(unbreakable),
    line,
    'A map title never breaks inside a word',
  )
  await picker.getByRole('button', { name: /^(Close|Fermer)$/ }).tap()
  await picker.waitFor({ state: 'hidden' })
}

async function chooseMapOptions({ page, text }) {
  assert.equal(
    await page
      .getByRole('status')
      .getByText(text.humans, { exact: true })
      .count(),
    1,
  )
  const increase = page.getByRole('button', { name: /^(Increase|Augmenter)/ })
  assert.equal(await increase.count(), 2)
  await increase.nth(0).tap()
  await increase.nth(1).tap()
  await page.getByRole('radio', { name: /^(Medium|Moyenne|M)$/ }).check()
}

async function followNativeProtocol({ bridge }, generate) {
  const launches = () => bridge.commands(22).length
  await generate.tap()
  await bridge.lastCommand([0])
  assert(await generate.isDisabled())
  await bridge.patch({ mode: 'menu' })
  await bridge.lastCommand([20, 2])
  await bridge.patch({ mode: 'lobby', selectedMap: undefined })
  await bridge.lastCommand([24, 0])
  await bridge.patch({ selectedMap: 'The King and Queen' })
  await bridge.lastCommand([48, 3, 2, 72, 0])
  await bridge.patch({
    customMap: true,
    selectedMap: 'Random Map',
    customMapOptions: { players: 3, humans: 2, size: 72, levels: 1 },
    wogOptions: Array(30).fill(-1),
  })
  await bridge.lastCommand([109, 0, 1])
  assert.equal(launches(), 0, 'WoG settings come back before the launch')
  await bridge.patch({ wogOptions: [1, -1, ...defaults] })
  await bridge.lastCommand([109, 1, 0])
  assert.equal(launches(), 0, 'Rules come back one at a time')
  await bridge.patch({ wogOptions: [1, 0, ...defaults] })
  await bridge.lastCommand([22])
  assert.equal(
    launches(),
    1,
    'Launch exactly once after all settings acknowledge',
  )
}

async function checkLoading({ page, bridge, viewport }, picture) {
  const progress = page.getByRole('progressbar')
  const navigation = page.getByRole('navigation')
  const tools = page.getByRole('main').getByRole('button')
  const hint = page.getByRole('main').getByRole('paragraph')
  await bridge.patch({ mode: 'dialog', sessionState: 5, dialogKind: undefined })
  await progress.waitFor()
  for (const generic of [navigation, tools, hint])
    assert.equal(
      await generic.count(),
      0,
      'No generic action over the native loader',
    )
  const status = page
    .getByRole('status')
    .filter({ has: page.getByRole('progressbar') })
  assertInside(
    await status.boundingBox(),
    { x: 0, y: 0, ...viewport },
    'Loading status fits',
  )
  await page.screenshot({ path: picture })
  await bridge.patch({
    mode: 'dialog',
    sessionState: 6,
    day: 1,
    dialogPresentation: undefined,
  })
  await progress.waitFor()
  assert.equal(
    await navigation.count(),
    0,
    'Loading remains through early gameplay',
  )
  await bridge.patch({ mode: 'map', sessionState: 6, turn: true })
  await progress.waitFor({ state: 'hidden' })
  await navigation.waitFor()
}

async function retryAfterFailure(browser) {
  const journey = await openLobby(browser, 'en', { width: 430, height: 932 })
  const { page, bridge, finish } = journey
  const generate = await openGenerator(journey)
  await generate.tap()
  await bridge.lastCommand([48])
  await bridge.patch({
    mode: 'dialog',
    dialogKind: 'error',
    sessionState: 3,
    dialogTitle: 'Game message',
  })
  await page.getByText('Game message').first().waitFor()
  await bridge.replace(lobby)
  await openGenerator(journey)
  assert(await generate.isEnabled(), 'Native error unlocks a retry')
  await finish()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const viewport of sizes) {
      const journey = await openLobby(browser, language, viewport)
      const generate = await openGenerator(journey)
      await checkSetup(journey)
      await checkMapNames(journey)
      await chooseMapOptions(journey)
      await followNativeProtocol(journey, generate)
      await checkLoading(
        journey,
        `/tmp/newgame-loader-${name}-${language}-${viewport.width}.png`,
      )
      await journey.finish()
    }
  await retryAfterFailure(browser)
  assert(browser.isConnected())
  console.log(
    'PASS',
    name,
    'radio icons, FR/EN, bottom generator, reopened native protocol/WoG ack/one launch, loading actions hidden and error recovery',
  )
})
