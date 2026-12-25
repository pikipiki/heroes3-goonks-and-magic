import assert from 'node:assert/strict'
import {
  assertInside,
  boxesOverlap,
  colourSpread,
  elementReference,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const landscapes = [
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
]
const portrait = { width: 360, height: 659 }
const registeredIcon =
  '<script>window.goonkAssetURLs=[{path:"Mods/foo/Content/Sprites/mithril.png",url:"/web/h3-theme/resource-ore.png"}]</script>'
const mithril = {
  id: 7,
  key: 'mithril',
  name: 'Mithril',
  icon: 'mithril.png',
  scope: 'foo',
}
const market = {
  mode: 'market',
  turn: true,
  day: 8,
  resources: [9999, 9999, 9999, 9999, 9999, 9999, 9999999, 9999],
  resourceTypes: [
    ...['wood', 'mercury', 'ore', 'sulfur', 'crystal', 'gems', 'gold'].map(
      (key, index) => ({ id: index, key, scope: 'core', name: key }),
    ),
    mithril,
  ],
  marketQuotes: [
    [0, 1, 10, 1],
    [6, 5, 5000, 1],
    [7, 0, 2, 1],
  ],
}
const languages = {
  fr: {
    dialog: 'Marché',
    give: 'Tu donnes',
    receive: 'Tu reçois',
    names: 'Bois Mercure Minerai Soufre Cristaux Gemmes Or Mithril'.split(' '),
    short: '9,9k',
    kingdom: 'Ressources du royaume',
    trade: 'Échanger',
    close: 'Fermer',
    lots: 'Lots',
    more: 'Plus de lots',
  },
  en: {
    dialog: 'Marketplace',
    give: 'You give',
    receive: 'You receive',
    names: 'Wood Mercury Ore Sulfur Crystal Gems Gold Mithril'.split(' '),
    short: '9.9k',
    kingdom: 'Kingdom resources',
    trade: 'Exchange',
    close: 'Close',
    lots: 'Lots',
    more: 'More lots',
  },
}

function marketControls(page, words) {
  const dialog = page.getByRole('dialog', { name: words.dialog })
  const side = (name) => dialog.getByRole('region', { name })
  return {
    dialog,
    offer: (name) =>
      side(words.give).getByRole('button', { name: new RegExp(`^${name} `) }),
    request: (name) =>
      side(words.receive).getByRole('button', { name, exact: true }),
    button: (name) => dialog.getByRole('button', { name, exact: true }),
    summary: dialog.getByRole('status'),
  }
}

async function checkOffer(controls, words, name, message) {
  const tile = controls.offer(name)
  const quantity = name === words.names[6] ? '9 999 999' : words.short
  await tile.tap({ trial: true })
  const box = await visibleBox(tile, message)
  const label = await visibleBox(tile.getByText(name, { exact: true }), message)
  const value = await visibleBox(
    tile.getByText(quantity, { exact: true }),
    message,
  )
  assert(box.width >= 44 && box.height >= 44, 'Touch target: ' + message)
  assertInside(label, box, 'The name stays in its tile: ' + message)
  assertInside(value, box, 'The quantity stays in its tile: ' + message)
  assert(label.bottom <= value.y, 'The name clears the quantity: ' + message)
  assert(
    Math.abs(label.x - value.x) < 1,
    'Name and quantity share their left edge: ' + message,
  )
}

function followsViewport(controls, size) {
  return eventually(
    () => controls.dialog.boundingBox(),
    (box) => box.x + box.width <= size.width && box.height <= size.height,
    'The marketplace follows the viewport',
  )
}

async function checkLayout(page, words, size) {
  const controls = marketControls(page, words)
  const message = JSON.stringify(size)
  await page.setViewportSize(size)
  const frame = { x: 0, y: 0, ...size }
  await followsViewport(controls, size)
  if (size.width < size.height) {
    const kingdom = await visibleBox(
      page.getByRole('list', { name: words.kingdom }),
      message,
    )
    const dialog = await visibleBox(controls.dialog, message)
    assert(kingdom.bottom <= dialog.y + 1, 'Kingdom resources stay above')
  }
  for (const name of words.names)
    await checkOffer(controls, words, name, name + ' ' + message)
  for (const name of [words.trade, words.close])
    assertInside(
      await visibleBox(controls.button(name), message),
      frame,
      name + ' remains visible ' + message,
    )
}

async function checkSummaryFit(page, controls, size, resources) {
  await page.setViewportSize(size)
  await followsViewport(controls, size)
  const summary = await visibleBox(controls.summary, 'The summary is shown')
  assertInside(summary, { x: 0, y: 0, ...size }, 'The summary fits the screen')
  const parts = []
  for (const name of resources) {
    const icon = controls.summary.getByRole('img', { name, exact: true })
    parts.push(await visibleBox(icon, name))
  }
  for (const amount of ['20 000', '4'])
    parts.push(
      await visibleBox(controls.summary.getByText(amount, { exact: true })),
    )
  for (const part of parts)
    assertInside(part, summary, 'The exchange stays in its summary')
  for (const [index, part] of parts.entries())
    for (const other of parts.slice(index + 1))
      assert(!boxesOverlap(part, other), 'Icons and amounts stay apart')
}

async function checkExchange(page, words) {
  const controls = marketControls(page, words)
  const [gold, gems] = [words.names[6], words.names[5]]
  const icon = (name) =>
    controls.summary.getByRole('img', { name, exact: true })
  await controls.offer(gold).tap()
  await controls.request(gems).tap()
  await controls.dialog.getByRole('spinbutton', { name: words.lots }).fill('3')
  await controls.summary.getByText('15 000', { exact: true }).waitFor()
  await controls.summary.getByText('3', { exact: true }).waitFor()
  assert.match(
    await controls.summary.getAttribute('aria-label'),
    new RegExp(`15 000 ${gold} → 3 ${gems}`),
  )
  assert.equal(await controls.summary.getByRole('img').count(), 2)
  for (const [name, file] of [
    [gold, 'resource-gold.png'],
    [gems, 'resource-gems.png'],
  ]) {
    assert((await icon(name).getAttribute('src')).includes(file), file)
    assert(
      (await colourSpread(icon(name))) > 10,
      'The icon is painted: ' + file,
    )
  }
  const before = await elementReference(icon(gold))
  await controls.button(words.more).tap()
  await controls.summary.getByText('20 000', { exact: true }).waitFor()
  assert.equal(
    await elementReference(icon(gold)),
    before,
    'Quantity changes keep the decoded icon',
  )
  for (const size of [portrait, landscapes[0]])
    await checkSummaryFit(page, controls, size, [gold, gems])
  await controls.request(words.names[0]).tap()
  await controls.offer(words.names[7]).tap()
  assert(
    (await icon(words.names[7]).getAttribute('src')).includes(
      'resource-ore.png',
    ),
    'A resource added by a mod uses its registered icon',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, words] of Object.entries(languages)) {
    const page = await browser.newPage({
      viewport: landscapes[0],
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page, { markup: registeredIcon })
    await bridge.replace(market)
    for (const size of [...landscapes, portrait])
      await checkLayout(page, words, size)
    await checkExchange(page, words)
    assert.deepEqual(bridge.errors, [])
    await page.close()
    console.log(
      'PASS',
      name,
      language,
      'market tiles, full gold, fixed actions and exchange summary',
    )
  }
})
