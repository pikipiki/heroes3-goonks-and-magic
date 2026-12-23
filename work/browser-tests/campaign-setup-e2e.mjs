import assert from 'node:assert/strict'
import sharp from 'sharp'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 568, height: 320 },
  { width: 320, height: 740 },
]
const bonusNames = ['Start with 14 Pikemen', 'Start with 10 Wood']
const campaign = (bonus = -1, mode = 'campaign-scenario') => ({
  mode,
  rect: { x: 0, y: 0, w: 800, h: 600 },
  campaignScenario: {
    name: 'Long Live the Queen',
    selected: 0,
    bonus,
    difficulty: 1,
    chooseDifficulty: true,
    canStart: bonus >= 0,
    scenarioName: 'Homecoming',
    scenarioDescription:
      'Secure a foothold in Erathia and lead your army to victory.',
    mapRect: { x: 0, y: 0, w: 456, h: 600 },
    scenarios: [
      { id: 0, name: 'Homecoming', available: true },
      { id: 1, name: 'Next mission', available: false },
    ],
    bonuses: bonusNames.map((description, index) => ({
      id: index,
      description,
      rect: { x: 475 + 68 * index, y: 455, w: 58, h: 64 },
    })),
  },
})
const adventure = {
  mode: 'map',
  turn: true,
  heroName: 'Valeska',
  movement: 1500,
  day: 1,
  heroes: [],
  towns: [],
  armies: [],
  resources: [],
}

function createJourney(page, bridge) {
  const setup = page.getByRole('region', { name: 'Campaign setup' })
  return {
    page,
    bridge,
    setup,
    start: setup.getByRole('button', { name: /^Start(ing| scenario)/ }),
    bonus: (index) => setup.getByRole('button', { name: bonusNames[index] }),
    expectOnlySetup: async () => {
      await setup.waitFor()
      assert.equal(
        await page
          .getByRole('main')
          .getByRole('button', { name: 'New adventure' })
          .count(),
        0,
        'The main menu stays closed',
      )
    },
  }
}

async function checkSize(
  { page, bridge, setup, start, bonus, expectOnlySetup },
  size,
  name,
) {
  await page.setViewportSize(size)
  await bridge.replace(campaign())
  await expectOnlySetup()
  assert(await start.isDisabled())
  await setup.getByRole('combobox', { name: 'Scenario' }).tap()
  assert(
    await page.getByRole('option', { name: 'Next mission' }).isDisabled(),
    'Locked scenarios stay disabled',
  )
  await page.keyboard.press('Escape')
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
  for (const control of [start, setup.getByRole('button', { name: 'Close' })]) {
    const box = await control.boundingBox()
    const detail =
      'Campaign actions stay accessible after rotation ' +
      JSON.stringify({ name, size, box })
    assert(box.height >= 48 && box.width >= 48, detail)
    assertInside(box, { x: 0, y: 0, ...size }, detail)
  }
  await bonus(1).tap()
  await bridge.lastCommand([66, 1])
}

async function averageColour(locator) {
  const { channels } = await sharp(await locator.screenshot()).stats()
  return channels.slice(0, 3).map((channel) => channel.mean)
}

async function checkSelection({ page, bridge, setup, bonus }, size) {
  await page.setViewportSize(size)
  for (const choice of [1, 0]) {
    await bridge.replace(campaign(1 - choice))
    const idle = await averageColour(bonus(choice))
    await bonus(choice).tap()
    await bridge.lastCommand([66, choice])
    await bridge.replace(campaign(choice))
    assert.equal(await bonus(choice).getAttribute('aria-pressed'), 'true')
    assert.equal(
      await setup.getByRole('button', { pressed: true }).count(),
      1,
      'Previous bonus is deselected',
    )
    const selected = await averageColour(bonus(choice))
    const contrast = Math.max(
      ...selected.map((value, index) => Math.abs(value - idle[index])),
    )
    assert(
      contrast >= 20,
      'Selected bonus has a visible selection indicator ' +
        JSON.stringify({ size, choice, idle, selected }),
    )
  }
}

async function launch({ page, bridge, setup, start, expectOnlySetup }) {
  assert(await start.isEnabled())
  await start.tap()
  await bridge.lastCommand([67])
  assert(await start.isDisabled())
  await bridge.replace(campaign(0, 'campaign-intro'))
  await expectOnlySetup()
  await setup.getByRole('button', { name: /^Continue/ }).tap()
  await bridge.lastCommand([68])
  await bridge.replace(campaign(0, 'campaign-loading'))
  await expectOnlySetup()
  await setup
    .getByRole('heading', { name: 'Starting scenario…', level: 2 })
    .waitFor()
  await page.getByRole('progressbar', { name: 'Loading adventure…' }).waitFor()
  assert.equal(await page.getByRole('progressbar').count(), 1)
  await bridge.replace(adventure)
  await setup.waitFor({ state: 'hidden' })
  assert(await page.getByLabel('Touch game scene').isVisible())
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: sizes[0],
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  for (const size of sizes) await checkSize(journey, size, name)
  for (const size of sizes.slice(0, 2)) await checkSelection(journey, size)
  await launch(journey)
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'scenario/bonus selection, guarded launch, visible introduction skip and loading-to-map transitions',
  )
})
