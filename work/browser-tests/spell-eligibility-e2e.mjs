import assert from 'node:assert/strict'
import { forEachBrowser, openEngineBridge } from './engine-bridge-fixture.mjs'

const units = [
  { stackId: 1, x: 102, y: 196, name: 'Ally', enemy: false, count: 20 },
  { stackId: 2, x: 146, y: 196, name: 'Immune ally', enemy: false, count: 20 },
  { stackId: 3, x: 718, y: 196, name: 'Enemy', enemy: true, count: 20 },
]
const targeting = (offensive) => ({
  mode: 'battle',
  round: 1,
  activeStack: 1,
  manualControl: true,
  spellTargeting: true,
  selectedSpell: offensive ? 'Magic Arrow' : 'Fire Shield',
  battleUnits: units,
  battleCells: units.map((unit, index) => ({
    hex: index + 1,
    x: unit.x,
    y: unit.y,
    spellTarget: index === (offensive ? 2 : 0),
  })),
  activeUnit: { controlled: true },
  canAct: false,
})

async function checkTargets(page, offensive) {
  const bar = page.getByRole('navigation', { name: 'Game actions' })
  const target = (label) => page.getByRole('menuitem', { name: label })
  await bar.getByRole('button', { name: 'More actions' }).tap()
  await page.getByRole('menuitem', { name: 'Targets' }).tap()
  await bar.getByRole('button', { name: 'Choose target' }).tap()
  const immune = target(/^2\. Immune ally × 20/)
  await immune.waitFor()
  assert(await immune.isDisabled())
  assert.match(await immune.textContent(), /Cannot target/)
  assert.equal(await target(/^1\. Ally × 20/).isDisabled(), offensive)
  await page.touchscreen.tap(5, 5)
  await immune.waitFor({ state: 'hidden' })
  await bar.getByRole('button', { name: 'Back' }).tap()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page)
  for (const size of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(size)
    for (const offensive of [false, true]) {
      await bridge.replace(targeting(offensive))
      await checkTargets(page, offensive)
    }
  }
  assert.deepEqual(bridge.errors, [])
  console.log(
    name +
      ': protective/offensive eligibility passed in portrait and landscape',
  )
})
