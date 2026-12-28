import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { townBuildingNames } from '../../generated/web/town-building-names.mjs'
import { townBuildingArt } from '../../generated/web/town/building-art.mjs'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import '../../scripts/register-browser-modules.mts'

const { TOWN_SITES, factionPortraitBuildings } =
  await import('../../web/town-portrait.mjs')

const sprites = path.resolve(
  import.meta.dirname,
  '../../mod/goonk/Content/Sprites2x/goonk',
)
const assets = readdirSync(sprites)
  .filter((file) => /^(structure|outline)-.*\.png$/.test(file))
  .map((file) => ({
    path: 'Mods/goonk/Content/Sprites2x/goonk/' + file,
    url: '/town-assets/' + file,
  }))
const markup = `<script>window.goonkAssetURLs=${JSON.stringify(assets)}</script>`
const factions = ['goonk', ...Object.keys(townBuildingArt)]
const sizes = [
  { width: 360, height: 659 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
]
const wording = {
  en: {
    region: 'Town buildings',
    dock: 'Build',
    more: 'More actions',
    machines: {
      ballista: 'Ballista',
      ammoCart: 'Ammo Cart',
      firstAidTent: 'First Aid Tent',
    },
  },
  fr: {
    region: 'Bâtiments de la ville',
    dock: 'Construire',
    more: 'Autres actions',
    machines: {
      ballista: 'Baliste',
      ammoCart: 'Chariot de munitions',
      firstAidTent: 'Tente de premiers soins',
    },
  },
}
const plain = (text) => text.replace(/\s+/g, ' ').trim()
const familyOf = (key) =>
  key
    .replace(/dwellingUp\d?Lvl/, 'dwellingLvl')
    .replace(/B$/, '')
    .replace(/mageGuild\d/, 'mageGuild1')
    .replace(/citadel|castle/, 'fort')
    .replace(/townHall|cityHall|capitol/, 'villageHall')

function builtTown(faction) {
  const keys =
    faction === 'goonk'
      ? TOWN_SITES.flatMap((site) => site[1])
      : Object.keys(townBuildingArt[faction])
  const bases = new Map()
  return [...new Set(keys)].map((key, id) => {
    const family = familyOf(key)
    if (!bases.has(family)) bases.set(family, id)
    const baseId = bases.get(family)
    return {
      id,
      baseId,
      upgradeId: id === baseId ? -1 : baseId,
      key: `${faction === 'goonk' ? 'goonk' : 'core'}:${key}`,
      name: townBuildingNames[faction]?.[key]?.en || key,
      built: true,
    }
  })
}

const townState = (faction, buildings, machine) => ({
  mode: 'town',
  turn: true,
  day: 8,
  resources: [999, 999, 999, 999, 999, 999, 9999999],
  townName: 'Castle',
  armies: [],
  townFaction: `${faction === 'goonk' ? 'goonk' : 'core'}:${faction}`,
  buildings,
  townWarMachine: machine,
})

async function picture(page) {
  const { data, info } = await sharp(await page.screenshot())
    .removeAlpha()
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  return (left, top) => data[top * info.width + left]
}

const range = (from, until) =>
  Array.from({ length: Math.max(0, until - from) }, (_, step) => from + step)

function assertWholeCaption(shade, box, { label, name }) {
  const [left, top] = [Math.floor(box.x) + 2, Math.floor(box.y) + 2]
  const right = Math.ceil(box.x + box.width) - 3
  const bottom = Math.ceil(box.y + box.height) - 2
  const ink = (points) => points.filter((point) => point >= 150).length
  const sides = range(top, bottom).flatMap((row) => [
    shade(left, row),
    shade(right, row),
  ])
  const base = range(left, right + 1).map((column) => shade(column, bottom))
  const tails = (name.match(/[gjpqyçQ,]/g) ?? []).length
  assert.equal(ink(sides), 0, `The caption keeps its margins ${label} ${name}`)
  assert(ink(base) <= tails * 4, `The caption is whole ${label} ${name}`)
}

const overlap = (one, two) =>
  one.x < two.x + two.width - 0.25 &&
  two.x < one.x + one.width - 0.25 &&
  one.y < two.y + two.height - 0.25 &&
  two.y < one.y + one.height - 0.25

async function measureTown({ page, places, scene, names, label }) {
  const frame = await scene.boundingBox()
  const shade = await picture(page)
  const cells = []
  for (const [index, place] of (await places.all()).entries()) {
    const name = names[index]
    const caption = place.getByText(name)
    assert.equal(await place.getAttribute('aria-label'), name)
    assert.equal(plain(await place.textContent()), plain(name), label)
    const cell = await place.boundingBox()
    const text = await caption.boundingBox()
    assert(cell.width >= 44 && cell.height >= 44, 'Large enough ' + label)
    assertInside(cell, frame, 'The building stays in the town ' + label)
    assertInside(text, cell, 'The caption stays in its building ' + label)
    assert(Math.abs(text.y + text.height - cell.y - cell.height) < 1, label)
    assertWholeCaption(shade, text, { label, name })
    for (const other of cells)
      assert(!overlap(cell, other.cell), 'Buildings never overlap ' + label)
    cells.push({ cell, text })
  }
  return cells
}

function drawnPixels({ full, empty, cell, text }) {
  const columns = range(Math.ceil(cell.x), Math.floor(cell.x + cell.width))
  return range(Math.ceil(cell.y), Math.floor(text.y)).flatMap((row) =>
    columns.filter((at) => full(at, row) !== empty(at, row)),
  ).length
}

async function pictureOf({ page, bridge }, state) {
  await bridge.replace(state)
  for (let frame = 0; frame < 5; frame += 1) await bridge.settle()
  return picture(page)
}

const checkDrawn = ({ page, bridge, state, cells }) =>
  eventually(
    async () => {
      const empty = await pictureOf(
        { page, bridge },
        { ...state, buildings: [] },
      )
      const full = await pictureOf({ page, bridge }, state)
      return cells.map((place) => drawnPixels({ full, empty, ...place }))
    },
    (counts) => counts.every((count) => count > 40),
    'Every building is drawn above its caption',
  )

async function checkDock({ page, bridge, words, state, size }) {
  const build = page.getByRole('button', { name: words.dock, exact: true })
  const icon = build.getByRole('presentation', { includeHidden: true })
  const side = size.width > 360 ? 24 : 20
  const { width, height } = await icon.boundingBox()
  assert.deepEqual({ width, height }, { width: side, height: side })
  for (const [key, name] of Object.entries(words.machines)) {
    await bridge.replace({
      ...state,
      townWarMachine: { key: 'core:' + key, name },
    })
    await page.getByRole('button', { name: words.more, exact: true }).tap()
    const row = page.getByRole('menuitem', { name })
    await row.scrollIntoViewIfNeeded()
    const label = await row.getByText(name, { exact: true }).boundingBox()
    assertInside(label, await row.boundingBox(), 'The machine name fits')
    await page.keyboard.press('Escape')
    await row.waitFor({ state: 'detached' })
  }
}

async function visitTown({ page, bridge, words, language, faction, seen }) {
  const buildings = builtTown(faction)
  const known = factionPortraitBuildings(360, 400, buildings, faction)
  const state = townState(faction, buildings)
  const places = page
    .getByRole('region', { name: words.region })
    .getByRole('button')
  const scene = page.getByLabel(/^(Touch game scene|Scène de jeu tactile)$/)
  const names = known.map(({ key, name }) =>
    plain(townBuildingNames[faction]?.[key]?.[language] || name),
  )
  for (const size of sizes) {
    const label = JSON.stringify({ language, faction, size })
    await page.setViewportSize(size)
    await bridge.replace(state)
    await eventually(
      () => places.count(),
      (count) => count === known.length,
      'All buildings are shown ' + label,
    )
    await bridge.settle()
    const cells = await measureTown({ page, places, scene, names, label })
    const key = faction + size.width
    if (seen.has(key)) assert.deepEqual(cells, seen.get(key), label)
    else {
      seen.set(key, cells)
      await checkDrawn({ page, bridge, state, cells })
    }
    if (faction === 'goonk')
      await checkDock({ page, bridge, words, state, size })
  }
  await bridge.clear()
  await places.first().tap()
  await bridge.settle()
  assert.equal(bridge.commands(39).length, 1, 'One tap opens one building')
  await bridge.replace({ mode: 'map', turn: true })
  await places.first().waitFor({ state: 'detached' })
}

await forEachBrowser(async ({ name, browser }) => {
  const seen = new Map()
  for (const [language, words] of Object.entries(wording)) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    await page.route('**/town-assets/*', (route) =>
      route.fulfill({
        path: path.join(sprites, path.basename(route.request().url())),
      }),
    )
    const bridge = await openEngineBridge(page, { markup })
    for (const faction of factions)
      await visitTown({ page, bridge, words, language, faction, seen })
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log('PASS', name, factions.length, 'towns, whole names, still cells')
})
