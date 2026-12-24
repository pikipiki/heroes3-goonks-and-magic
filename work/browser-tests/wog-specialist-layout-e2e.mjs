import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  elementReference,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { boxOf, expectOnScreen, settled } from './shell-journey.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
const sourceProgression = {
  family: 'Paingpaing',
  attackDefense: 3,
  damage: 1,
  healthPercent: 28,
}
const heroState = (warMachines) => ({
  mode: 'hero',
  turn: true,
  armies: [],
  heroWindow: {
    id: 1,
    owned: true,
    name: 'Gardien des Goonks',
    level: 19,
    mana: 10,
    manaLimit: 10,
    skills: [],
    slots: Array.from({ length: 19 }, (_empty, slot) => ({ slot })),
    backpack: [],
    primarySkills: [2, 2, 1, 1],
    specialty: {
      name: 'Gardien de Paingpaing',
      description: 'Renforce sa famille et ses évolutions.',
      sourceProgression: { ...sourceProgression, warMachines },
    },
  },
})

async function openSkills(page) {
  await page.getByRole('dialog').getByRole('combobox').tap()
  await page.getByRole('option', { name: 'Compétences' }).tap()
}

async function checkSpecialty({ page, bridge }, warMachines, viewport, place) {
  const state = heroState(warMachines)
  await page.setViewportSize(viewport)
  await bridge.replace({ mode: 'map', turn: true })
  await bridge.replace(state)
  await openSkills(page)
  const family = page.getByText(/combat uniquement/)
  const machines = page.getByText(/tente et chariot/)
  await expect(family, place).toBeVisible()
  await expect(machines, place).toHaveCount(warMachines ? 1 : 0)
  const close = page.getByRole('button', { name: 'Fermer', exact: true })
  await settled(async () => {
    const text = await boxOf(family)
    expect(text.x, place).toBeGreaterThanOrEqual(0)
    expect(text.right, place).toBeLessThanOrEqual(viewport.width + 1)
    const box = await boxOf(close)
    expect(Math.min(box.width, box.height), place).toBeGreaterThanOrEqual(44)
    expectOnScreen(box, viewport, place)
  }, place)
  await close.click({ trial: true })
  const dialog = page.getByRole('dialog')
  const reference = await elementReference(family)
  const content = await dialog.ariaSnapshot({ mode: 'ai' })
  for (let update = 0; update < 30; update += 1) await bridge.replace(state)
  assert.equal(await elementReference(family), reference, place)
  assert.equal(await dialog.ariaSnapshot({ mode: 'ai' }), content, place)
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page)
  for (const warMachines of [false, true])
    for (const viewport of viewports) {
      const place = `${name} ${warMachines} ${viewport.width}x${viewport.height}`
      await checkSpecialty({ page, bridge }, warMachines, viewport, place)
    }
  assert.deepEqual(bridge.errors, [])
  console.log(`PASS ${name}: specialist information at seven sizes`)
})
