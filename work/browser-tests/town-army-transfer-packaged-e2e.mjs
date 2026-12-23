import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8782'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const language = process.env.ARMY_LANGUAGE || 'fr'
const engine = process.env.ARMY_BROWSER === 'webkit' ? webkit : chromium
const browser = await engine.launch({ headless: true })
const page = await browser.newPage({
  viewport: { width: 430, height: 873 },
  hasTouch: true,
})
const pageErrors = []
page.on('pageerror', (error) => pageErrors.push(error.message))
const wait = (predicate, parameters) =>
  page.waitForFunction(predicate, parameters, { timeout: 120000 })
const command = (...parameters) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...parameters, ...Array(6 - parameters.length).fill(0)],
  )
const currentArmies = () => page.evaluate(() => goonkMobileState.armies)
const totalCreatures = (army) =>
  army.slots.reduce((total, troop) => total + (troop?.count || 0), 0)

async function enterTown() {
  await silenceTestAudio(page)
  await page.addInitScript(
    (locale) => localStorage.setItem('heroes-goonk.language', locale),
    language,
  )
  if (siteRoot) {
    const manifest = await page.request.get(`${origin}/engine-build.json`)
    assert(manifest.ok())
    assert.deepEqual(
      await manifest.body(),
      await readFile(join(siteRoot, 'engine-build.json')),
    )
  }
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  assert.equal(await page.locator('html').getAttribute('lang'), language)
  await command(20, 1)
  await wait(
    () => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady,
  )
  const map = await page.evaluate(() =>
    goonkMobileState.maps.find(
      (candidate) =>
        /003-Goonks-WoG$/.test(candidate.path) || candidate.name === 'Goonks',
    ),
  )
  assert(map, 'The Goonk showcase map is available')
  await page
    .locator('#mobile-map-select')
    .selectOption(String(map.index), { force: true })
  await wait((name) => goonkMobileState.selectedMap === name, map.name)
  await command(22)
  await wait(
    () =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.turn &&
      goonkMobileState.heroName,
  )
  await command(5, 0)
  await wait(
    () =>
      goonkMobileState.mode === 'town' && goonkMobileState.armies?.length === 2,
  )
}

async function selectSplitAndMove(garrison, hero) {
  const openArmy = page.locator('[data-ui=army]')
  if (!(await openArmy.isVisible()))
    await page.locator('.mobile-nav > .ui-overflow-trigger').tap()
  await openArmy.tap()
  const panel = page.locator('.army-panel')
  await panel.waitFor()
  const split = panel.locator('#army-split')
  assert(await split.isDisabled())
  const sourceSlot = hero.slots.findIndex((troop) => troop?.count > 1)
  const freeSlot = garrison.slots.findIndex((troop) => !troop)
  assert(sourceSlot >= 0 && freeSlot >= 0)
  const expected = hero.slots[sourceSlot]
  await panel
    .locator(`[data-army="${hero.id}"][data-slot="${sourceSlot}"]`)
    .tap()
  await panel.locator('.army-split-toggle').tap()
  assert(await split.isChecked())
  await panel.locator('.army-transfer-tools input[type=number]').fill('1')
  await panel
    .locator(`[data-army="${garrison.id}"][data-slot="${freeSlot}"]`)
    .tap()
  await wait(
    ({ garrisonId, heroId, sourceSlot, freeSlot, troopId, initialCount }) => {
      const armies = goonkMobileState.armies
      const moved = armies.find((army) => army.id === garrisonId)?.slots[
        freeSlot
      ]
      const left = armies.find((army) => army.id === heroId)?.slots[sourceSlot]
      return (
        moved?.id === troopId &&
        moved.count === 1 &&
        left?.count === initialCount - 1
      )
    },
    {
      garrisonId: garrison.id,
      heroId: hero.id,
      sourceSlot,
      freeSlot,
      troopId: expected.id,
      initialCount: expected.count,
    },
  )
  await panel
    .getByText(/^(?:Choisis une troupe|Choose a unit), /u)
    .waitFor({ timeout: 120000 })
  return panel
}

async function tapAfterScroll(button) {
  await button.scrollIntoViewIfNeeded()
  await button.tap()
}

async function checkBulkTransfers(panel, garrison, hero) {
  const initialTotal = totalCreatures(garrison) + totalCreatures(hero)
  const transferTo = (army) =>
    panel
      .locator('.army-roster')
      .filter({ has: page.locator(`[data-army="${army.id}"]`) })
      .locator('.army-transfer-all')
  await tapAfterScroll(transferTo(hero))
  await wait(
    (armyId) =>
      goonkMobileState.armies
        .find((army) => army.id === armyId)
        .slots.every((troop) => !troop),
    garrison.id,
  )
  assert.equal(totalCreatures((await currentArmies())[1]), initialTotal)
  assert(await panel.isVisible())

  await page.setViewportSize({ width: 844, height: 390 })
  const menu = panel.locator('.army-transfer-tools > .ui-overflow-trigger')
  await menu.waitFor()
  const bounds = await menu.boundingBox()
  assert(bounds?.height >= 48, 'The landscape actions menu has a 48 px target')
  await tapAfterScroll(transferTo(garrison))
  await wait(
    (armyId) =>
      goonkMobileState.armies
        .find((army) => army.id === armyId)
        .slots.reduce((count, troop) => count + (troop?.count || 0), 0) === 1,
    hero.id,
  )
  const [garrisonAfter, heroAfter] = await currentArmies()
  assert.equal(totalCreatures(garrisonAfter), initialTotal - 1)
  assert.equal(totalCreatures(heroAfter), 1)
  assert(await panel.isVisible())
}

try {
  await enterTown()
  console.log('Native town ready')
  const [garrison, hero] = await currentArmies()
  const panel = await selectSplitAndMove(garrison, hero)
  console.log('Native split confirmed')
  await checkBulkTransfers(panel, garrison, hero).catch(async (error) => {
    console.error('Army panel at the failure:', await panel.innerText())
    throw error
  })
  assert.deepEqual(pageErrors, [])
  console.log(
    'PASS native split, bulk transfers in both directions, and retention of the last creature',
  )
} finally {
  await browser.close()
}
