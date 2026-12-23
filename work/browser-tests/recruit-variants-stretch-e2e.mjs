import assert from 'node:assert/strict'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
  { width: 1728, height: 1117 },
]
const wording = {
  fr: {
    chooser: 'Créatures et évolutions',
    animated: /anim/i,
    names: [
      'Élémentaire du Feu',
      'Élémentaire d’Énergie',
      'Élémentaire de plasma',
      'Élémentaire de feu ancestral',
    ],
  },
  en: {
    chooser: 'Creatures and evolutions',
    animated: /^Animated/,
    names: [
      'Fire Elemental',
      'Energy Elemental',
      'Plasma Elemental',
      'Ancestral Fire Elemental',
    ],
  },
}
const ranks = ['I', 'II', 'III', 'IV']
const unit = (name, index) => ({
  id: index + 1,
  name,
  upgradeRank: index + 1,
  count: 12,
  attack: 14,
  defense: 10,
  damageMin: 4,
  damageMax: 6,
  health: 35,
  speed: 10,
  cost: [0, 0, 0, 0, 0, 0, 500, 0],
  description: 'Fire',
  nativeFlags: { flying: true },
  preview: { x: index * 100, y: 0, w: 80, h: 80 },
})
const hire = (units) => ({
  mode: 'recruit',
  turn: true,
  day: 8,
  resources: [300, 300, 300, 300, 300, 300, 299999, 300],
  recruitUnit: units[0],
  recruitAmount: 1,
  recruitMaximum: 12,
  previewUnits: units,
  armies: [],
})

async function checkTiles({ tiles, names, label }) {
  const boxes = await Promise.all(tiles.map((tile) => tile.boundingBox()))
  const columns = boxes.filter((box) => box.y === boxes[0].y).length
  for (const [index, tile] of tiles.entries()) {
    const box = boxes[index]
    const lead = boxes[index - (index % columns)]
    assert(Math.abs(box.height - lead.height) <= 1, 'A row is even ' + label)
    assert(Math.abs(box.width - lead.width) <= 1, 'Same widths ' + label)
    if (index >= columns)
      assert(
        box.y >= boxes[index - columns].y + boxes[index - columns].height,
        'Rows never overlap ' + label,
      )
    for (const text of [names[index], ranks[index]])
      assertInside(
        await tile.getByText(text, { exact: true }).last().boundingBox(),
        box,
        'The whole text is readable ' + label,
      )
  }
}

async function checkChoice({ page, bridge, words, count, size }) {
  const units = words.names.slice(0, count).map(unit)
  const chooser = page.getByRole('group', { name: words.chooser })
  const preview = page.getByLabel(words.animated)
  await bridge.replace(hire(units))
  await page.getByRole('heading', { name: units[0].name, level: 2 }).waitFor()
  await bridge.settle()
  if (count === 1)
    return assert.equal(await chooser.count(), 0, 'One form needs no chooser')
  const tiles = await chooser.getByRole('button').all()
  assert.equal(tiles.length, count)
  const label = JSON.stringify({ size, count })
  await checkTiles({ tiles, names: words.names, label })
  const before = await preview.boundingBox()
  await bridge.clear()
  await tiles.at(-1).tap()
  await bridge.settle()
  assert.equal(bridge.pointers().length, 1, 'One tap selects one form')
  assert.deepEqual(await preview.boundingBox(), before, 'The picture is still')
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, words] of Object.entries(wording)) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    for (const size of sizes) {
      await page.setViewportSize(size)
      for (const count of [1, 2, 3, 4])
        await checkChoice({ page, bridge, words, count, size })
    }
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log('PASS', name, 'even forms, whole names and a still picture')
})
