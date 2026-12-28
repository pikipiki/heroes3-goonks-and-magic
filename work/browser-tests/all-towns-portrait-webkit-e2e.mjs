import assert from 'node:assert/strict'
import { townBuildingArt } from '../../generated/web/town/building-art.mjs'
import { townBuildingNames } from '../../generated/web/town-building-names.mjs'
import {
  assertInside,
  boxesOverlap,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import '../../scripts/register-browser-modules.mts'

const { factionPortraitBuildings } = await import('../../web/town-portrait.mjs')

const portrait = { width: 430, height: 873 }
const phone = { width: 360, height: 659 }
const landscape = { width: 932, height: 430 }
const shortLandscape = { width: 716, height: 279 }
const openBuilding = 39
const regions = {
  fr: 'Bâtiments de la ville',
  en: 'Town buildings',
}
const kingdom = {
  turn: true,
  day: 8,
  resources: [999, 999, 999, 999, 999, 999, 9999999],
  armies: [],
}

function buildingFamily(key) {
  if (['citadel', 'castle'].includes(key)) return 'fort'
  if (['townHall', 'cityHall', 'capitol'].includes(key)) return 'villageHall'
  return key
    .replace(/dwellingUp\d?Lvl/, 'dwellingLvl')
    .replace(/mageGuild\d/, 'mageGuild1')
}

function builtTown(faction) {
  const bases = new Map()
  return Object.keys(townBuildingArt[faction]).map((key, index) => {
    const family = buildingFamily(key)
    if (!bases.has(family)) bases.set(family, index)
    const baseId = bases.get(family)
    return {
      id: index,
      baseId,
      upgradeId: index === baseId ? -1 : baseId,
      key: 'core:' + key,
      name: townBuildingNames[faction]?.[key]?.en || key,
      built: true,
    }
  })
}

function expectedNames(faction, buildings, language) {
  return factionPortraitBuildings(360, 400, buildings, faction).map(
    ({ id: buildingId }) => {
      const building = buildings[buildingId]
      const key = building.key.split(':').at(-1)
      const names = townBuildingNames[faction]?.[key]
      return {
        buildingId,
        name: names?.[language] || building.name,
      }
    },
  )
}

async function checkBuildings(page, region, expected, size, message) {
  await page.setViewportSize(size)
  const boxes = []
  for (const { name } of expected) {
    const button = region.getByRole('button', { name, exact: true })
    await button.tap({ trial: true })
    const box = await visibleBox(button, message + name)
    assert(box.width >= 44 && box.height >= 44, 'Touch target ' + name)
    assertInside(box, { x: 0, y: 0, ...size }, 'On screen ' + message + name)
    boxes.push({ name, box })
  }
  for (const [index, first] of boxes.entries())
    for (const second of boxes.slice(index + 1))
      assert(
        !boxesOverlap(first.box, second.box),
        `${message}${first.name} clears ${second.name}`,
      )
  return boxes
}

async function checkTown(page, bridge, faction, language) {
  const buildings = builtTown(faction)
  const expected = expectedNames(faction, buildings, language)
  const region = page.getByRole('region', { name: regions[language] })
  const town = {
    ...kingdom,
    mode: 'town',
    townFaction: 'core:' + faction,
    townName: faction,
    buildings,
  }
  await bridge.replace(town)
  await region
    .getByRole('button', { name: expected[0].name, exact: true })
    .waitFor()
  assert(expected.length > 10, 'The town is fully built')
  assert.equal(await region.getByRole('button').count(), expected.length)
  const geometry = {}
  for (const size of [phone, landscape, shortLandscape, portrait])
    geometry[size.width] = await checkBuildings(
      page,
      region,
      expected,
      size,
      `${faction} ${language} ${size.width} `,
    )
  await bridge.clear()
  await region.getByRole('button').first().tap()
  const first = await region.getByRole('button').first().ariaSnapshot()
  const tapped = expected.find(({ name }) => first.includes(`"${name}"`))
  await bridge.lastCommand([openBuilding, tapped.buildingId])
  assert.equal(
    bridge.commands(openBuilding).length,
    1,
    'One tap opens exactly one building',
  )
  await bridge.replace({ ...kingdom, mode: 'map' })
  await region.waitFor({ state: 'hidden' })
  return Object.values(geometry).map((boxes) => boxes.map(({ box }) => box))
}

await forEachBrowser(async ({ name, browser }) => {
  const layouts = {}
  for (const language of ['en', 'fr']) {
    const page = await browser.newPage({
      viewport: portrait,
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page)
    layouts[language] = {}
    for (const faction of Object.keys(townBuildingArt)) {
      layouts[language][faction] = await checkTown(
        page,
        bridge,
        faction,
        language,
      )
      console.log('PASS', name, language, faction, 'buildings and tap')
    }
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  assert.deepEqual(
    layouts.fr,
    layouts.en,
    'Translations never move or resize a building',
  )
})
