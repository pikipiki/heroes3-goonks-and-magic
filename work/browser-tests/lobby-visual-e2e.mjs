import assert from 'node:assert/strict'
import {
  assertInside,
  colourSpread,
  elementReference,
  expectClass,
  forEachBrowser,
} from './engine-bridge-fixture.mjs'
import {
  artwork,
  checkCustomValues,
  customise,
  decorative,
  lobby,
  openLobby,
  players,
  portrait,
  sizes,
  waitForArtwork,
} from './lobby-visual-journey.mjs'

const pictures = process.env.REVIEW_OUTPUT || '/tmp'

async function preloadCastles(browser) {
  let release
  const delayed = new Promise((resolve) => {
    release = resolve
  })
  let requested
  const journey = await openLobby(browser, 'en', async (page) => {
    await page.route('**/web/h3-theme/lobby/tower.webp', async (route) => {
      await delayed
      await route.fallback()
    })
    requested = page.waitForRequest('**/web/h3-theme/lobby/tower.webp')
  })
  const { bridge, own, start, picker, closePicker } = journey
  await bridge.replace(lobby)
  await requested
  assert.equal(
    await artwork(own).count(),
    0,
    'The initial random castle must not flash while the default map is being selected',
  )
  await bridge.patch({ selectedMap: 'The King and Queen', selectedFaction: 9 })
  await waitForArtwork(own, '/goonk.webp')
  assert(await start.isEnabled())
  await own.tap()
  assert.equal(await own.getAttribute('aria-busy'), 'true')
  await bridge.settle()
  assert.equal(
    await picker.count(),
    0,
    'The castle picker waits for the preloading artwork',
  )
  release()
  await picker.waitFor()
  const tiles = picker.getByRole('figure')
  assert.equal(await tiles.count(), 10)
  assert((await picker.getByRole('presentation', decorative).count()) > 10)
  for (const tile of await tiles.all()) {
    await tile.scrollIntoViewIfNeeded()
    assert(
      (await colourSpread(tile)) > 12,
      'Every castle illustration is drawn',
    )
  }
  await closePicker()
  return journey
}

async function pressChoiceCard({ page, player, picker, closePicker }) {
  const card = player(1)
  await waitForArtwork(card, '/town/dungeon/structures/castle.webp')
  await card.scrollIntoViewIfNeeded()
  await card.hover()
  await expectClass(card, 'ui-choice-tile', 'Faction cards share the tile')
  const released = await card.boundingBox()
  await page.mouse.down()
  const pressed = await card.boundingBox()
  await page.mouse.up()
  for (const key of ['x', 'y', 'width', 'height'])
    assert(
      Math.abs(pressed[key] - released[key]) <= 1,
      'Choice card ' + key + ' remains stable through the press',
    )
  await waitForArtwork(
    picker.getByRole('button', { name: 'Dungeon' }),
    '/town/dungeon/structures/castle.webp',
  )
  assert.equal(
    await picker.count(),
    1,
    'One press opens the player faction picker',
  )
  await closePicker()
}

async function checkPicker(journey, size, name) {
  const { page, own, start, picker, closePicker, maps, player } = journey
  await page.setViewportSize(size)
  await maps.scrollIntoViewIfNeeded()
  await start.tap({ trial: true })
  const fixed = await start.boundingBox()
  assert(
    fixed.width >= 48 &&
      fixed.height >= 48 &&
      fixed.y + fixed.height <= size.height + 1,
  )
  assert.equal(await page.getByRole('combobox').count(), 0)
  await own.tap()
  const tile = picker.getByRole('button', { name: 'Castle', exact: true })
  await tile.scrollIntoViewIfNeeded()
  const box = await tile.boundingBox()
  assert(
    box.width >= 44 && box.height >= 44 && box.x + box.width <= size.width + 1,
  )
  assertInside(
    await tile.getByText('Castle', { exact: true }).boundingBox(),
    box,
    'Faction name must stay inside its tile',
  )
  await page.screenshot({
    path: `${pictures}/lobby-castle-picker-${name}-${size.width}.png`,
  })
  await closePicker()
  await player(1).scrollIntoViewIfNeeded()
  assert.deepEqual(
    await start.boundingBox(),
    fixed,
    'The start action does not scroll',
  )
  await maps.scrollIntoViewIfNeeded()
  await page.screenshot({
    path: `${pictures}/lobby-visual-${name}-${size.width}.png`,
  })
}

async function searchMaps(journey) {
  const { page, bridge, picker, maps, own, start, player } = journey
  const group = picker.getByRole('group').getByRole('button')
  await page.setViewportSize(portrait)
  await own.tap({ trial: true })
  const figure = await elementReference(own.getByRole('figure'))
  await maps.tap()
  await picker
    .getByText('XL · 5 players · 1 human · 4 computers · Faction choice', {
      exact: true,
    })
    .waitFor()
  await picker
    .getByText('72 × 108 · 2 players · 1 human · 1 computer', { exact: true })
    .waitFor()
  assert.equal(await group.count(), 2)
  await picker.getByRole('searchbox').fill('No such scenario')
  await picker.getByText('No maps match your filters.').waitFor()
  assert.equal(await group.count(), 0)
  await picker.getByRole('searchbox').fill('River')
  await group.getByText('The River of Dreams').waitFor()
  assert.equal(await group.count(), 1)
  await group.tap()
  await bridge.lastCommand([24, 1])
  for (const control of [start, own, player(0)])
    assert(await control.isDisabled())
  await waitForArtwork(own, '/goonk.webp')
  await bridge.patch({ selectedMap: 'The River of Dreams' })
  assert(await start.isEnabled())
  assert.equal(
    await elementReference(own.getByRole('figure')),
    figure,
    'Pending map changes keep the current castle image',
  )
}

async function acknowledgeChoices(journey) {
  const { page, bridge, maps, own, start, player, picker, choose } = journey
  await choose(own, /^Castle$/)
  await bridge.lastCommand([37, 0])
  assert(await start.isDisabled())
  assert(await maps.isDisabled())
  await bridge.patch({ selectedFaction: 0 })
  assert(await start.isEnabled())
  await page
    .getByRole('radiogroup', { name: 'Difficulty' })
    .getByText('Expert')
    .tap()
  await bridge.lastCommand([25, 3])
  assert(await start.isDisabled())
  for (const level of await page
    .getByRole('radiogroup', { name: 'Difficulty' })
    .getByRole('radio')
    .all())
    assert(await level.isDisabled(), 'Difficulty waits for the engine')
  await bridge.patch({ difficulty: 3 })
  assert(await start.isEnabled())
  assert(await page.getByRole('radio', { name: 'Expert' }).isChecked())
  await choose(player(0), 'Tower')
  await bridge.lastCommand([57, 0, 2])
  await bridge.patch({ players: [{ ...players[0], faction: 2 }, players[1]] })
  await maps.focus()
  await page.keyboard.press('Enter')
  await picker.waitFor()
  await page.keyboard.press('Escape')
  await picker.waitFor({ state: 'hidden' })
}

async function generateMap(journey) {
  const { page, bridge, maps, start } = journey
  const card = maps.getByRole('emphasis')
  const emblem = maps.getByRole('presentation', decorative)
  await bridge.replace({
    ...lobby,
    selectedMap: 'The King and Queen',
    selectedFaction: 9,
  })
  await customise(journey)
  await checkCustomValues(journey)
  const reference = await elementReference(card)
  const source = await emblem.getAttribute('src')
  const expectSameIcon = async (message) => {
    assert.equal(await emblem.getAttribute('src'), source, message)
    assert((await colourSpread(emblem)) > 12, message)
  }
  const catalogue = [...lobby.maps, { index: 2, name: 'Another scenario' }]
  await bridge.patch({ maps: catalogue })
  await expectSameIcon('Catalog updates preserve the icon')
  assert.equal(
    await elementReference(card),
    reference,
    'Catalog updates keep the map card mounted',
  )
  const address = page.url()
  const generate = page.getByRole('button', { name: 'Generate and start' })
  await generate.tap()
  assert(await generate.isDisabled())
  assert(await start.isDisabled())
  await bridge.lastCommand([0])
  await bridge.replace({ mode: 'menu' })
  await bridge.lastCommand([20, 2])
  const draft = {
    ...lobby,
    maps: catalogue,
    selectedMap: 'The King and Queen',
    selectedFaction: 9,
    lobbyHumanCount: 2,
  }
  await bridge.replace(draft)
  await bridge.lastCommand([48, 4, 2, 108, 0])
  await bridge.replace({
    ...draft,
    customMap: true,
    selectedMap: 'Random Map',
    customMapOptions: { players: 4, humans: 2, size: 108, levels: 1 },
  })
  assert.equal(page.url(), address)
  await bridge.lastCommand([22])
  await maps.getByText('Random Map', { exact: true }).waitFor()
  await expectSameIcon('Custom maps keep the same icon')
  await checkCustomValues(journey)
  await bridge.replace({ mode: 'map', turn: true })
}

async function loadInFrench(browser) {
  const { page, bridge, own, choose } = await openLobby(browser, 'fr')
  await bridge.replace({
    ...lobby,
    selectedMap: 'Saved game',
    selectedFaction: 9,
    maps: [{ index: 0, name: 'Saved game' }],
  })
  await page.getByRole('heading', { name: 'Ton château' }).waitFor()
  await page.getByRole('button', { name: /Saved game/ }).waitFor()
  await bridge.replace({
    ...lobby,
    mode: 'load',
    selectedMap: 'Autosave',
    maps: [
      { index: 0, name: 'Autosave' },
      { index: 1, name: 'My adventure' },
    ],
  })
  await page
    .getByRole('heading', { name: 'Partie sauvegardée', level: 3 })
    .waitFor()
  const saves = page.getByRole('button', { name: /Choisir une sauvegarde/ })
  await saves.getByText('Sauvegarde automatique').waitFor()
  assert.equal(await page.getByRole('combobox').count(), 0)
  assert(await own.isHidden())
  assert.equal(await page.getByRole('radiogroup').count(), 0)
  await choose(saves, /adventure/i)
  await bridge.lastCommand([27, 1])
  await bridge.patch({ selectedMap: 'My adventure' })
  assert(
    await page.getByRole('button', { name: 'Charger une partie' }).isEnabled(),
  )
  assert.deepEqual(bridge.errors, [])
}

await forEachBrowser(async ({ name, browser }) => {
  const journey = await preloadCastles(browser)
  await pressChoiceCard(journey)
  for (const size of sizes) await checkPicker(journey, size, name)
  await searchMaps(journey)
  await acknowledgeChoices(journey)
  await generateMap(journey)
  assert.deepEqual(journey.bridge.errors, [])
  await loadInFrench(browser)
  console.log('PASS', name, 'castles, maps, literal names, four viewports')
})
