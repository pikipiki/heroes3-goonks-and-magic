import assert from 'node:assert/strict'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

import type { Locator, Page, ViewportSize } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

const viewports = [
  { width: 844, height: 390 },
  { width: 568, height: 320 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 390, height: 740 },
]
const [accept, inspectTavernHero] = [1, 72]
const base = {
  turn: true,
  day: 1,
  resources: [20, 20, 20, 20, 20, 20, 10000, 0],
  heroName: 'Christian',
  heroId: 1,
}
const tavern = {
  ...base,
  mode: 'dialog',
  dialogKind: 'tavern',
  tavern: {
    cost: 2500,
    canRecruit: false,
    recruitReason: 'Tu as déjà un héros dans cette ville.',
    rumor: 'Un dragon garde les montagnes.',
  },
  tavernHeroes: {
    0: { id: 1, name: 'Sorsha', className: 'Knight', level: 1 },
    1: { id: 2, name: 'Labetha', className: 'Elementalist', level: 1 },
  },
}
const chest = {
  title: 'Coffre au trésor',
  lines: ['Prends l’or ou donne-le contre de l’expérience.'],
  choices: ['2 000 or', '1 500 expérience'].map((label, index) => ({
    label,
    description: 'Récompense du coffre.',
    selectable: true,
    selected: index === 0,
    rect: { x: 50 + index * 100, y: 50, w: 80, h: 80 },
  })),
}
const skills = ['Attaque', 'Défense', 'Santé', 'Dégâts', 'Vitesse', 'Magie']
const commanderLevel = (selected: number, description: string) => ({
  ...base,
  mode: 'dialog',
  dialogKind: 'commander-level-up',
  dialogPresentation: {
    title: 'Commandant',
    lines: [],
    choices: skills.map((label, index) => ({
      label,
      description: index === selected ? description : 'Renforce le commandant.',
      selectable: true,
      selected: index === selected,
      rect: { x: 50 + index * 50, y: 200, w: 40, h: 40 },
    })),
  },
})

async function checkReachable(
  control: Locator,
  size: ViewportSize,
  message: string,
): Promise<void> {
  const box = await visibleBox(control, message)
  assertInside(box, { x: 0, y: 0, ...size }, message)
  assert(box.width >= 43 && box.height >= 43, 'Touch target ' + message)
  if (await control.isEnabled()) await control.tap({ trial: true })
}

async function checkTavern(
  page: Page,
  bridge: EngineBridge,
  size: ViewportSize,
): Promise<void> {
  await bridge.replace(tavern)
  const button = (name: string): Locator =>
    page.getByRole('button', { name, exact: true })
  for (const name of ['Sorsha', 'Labetha']) {
    await checkReachable(button('Équipement de ' + name), size, name)
    await checkReachable(button('Recruter ' + name), size, name)
    assert(await button('Recruter ' + name).isDisabled(), 'Refused: ' + name)
  }
  await checkReachable(button('Fermer'), size, 'tavern close')
  await button('Équipement de Labetha').tap()
  await bridge.lastCommand([inspectTavernHero])
  await bridge.replace({ ...base, mode: 'map' })
}

async function checkChest(
  page: Page,
  bridge: EngineBridge,
  size: ViewportSize,
): Promise<void> {
  await bridge.replace({ ...base, mode: 'dialog', dialogPresentation: chest })
  const dialog = page.getByRole('dialog', { name: 'Coffre au trésor' })
  const choices = dialog.getByRole('button', { name: /or$|expérience$/ })
  const confirm = page.getByRole('button', { name: /Confirmer/ })
  await confirm.first().waitFor()
  assert.equal(await confirm.count(), 1, 'A single confirmation is offered')
  for (const control of [choices.first(), choices.last(), confirm])
    await checkReachable(control, size, 'chest ' + JSON.stringify(size))
  await bridge.clear()
  await choices.last().tap()
  await bridge.settle()
  assert.deepEqual(
    bridge.pointers(),
    [[190, 90, 1]],
    'The choice reaches the engine at its own place',
  )
  await confirm.tap()
  await bridge.lastCommand([accept])
}

async function checkCommander(
  page: Page,
  bridge: EngineBridge,
  size: ViewportSize,
): Promise<void> {
  await bridge.replace(commanderLevel(0, 'Renforce le commandant.'))
  const field = page.getByRole('combobox', { name: 'Compétence du commandant' })
  const confirm = page.getByRole('button', { name: 'Valider la compétence' })
  await checkReachable(field, size, 'commander skill')
  await checkReachable(confirm, size, 'commander confirmation')
  await bridge.replace(commanderLevel(5, 'Longue description. '.repeat(150)))
  await checkReachable(confirm, size, 'confirmation after a long text')
  for (const name of ['focus', 'orientationchange', 'resize'])
    await bridge.emit(name, null)
  await checkReachable(confirm, size, 'confirmation after waking up')
}

async function checkCheats(
  page: Page,
  bridge: EngineBridge,
  size: ViewportSize,
): Promise<void> {
  await bridge.replace({ ...base, mode: 'map' })
  await page.getByRole('button', { name: 'Menu du jeu', exact: true }).tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Codes de triche' }).tap()
  await dialog.getByRole('heading', { name: 'Codes de triche' }).waitFor()
  const box = await visibleBox(dialog, 'The cheats page is shown')
  assert(
    box.width >= size.width - 1 && box.height >= size.height - 1,
    'The menu fills the screen ' + JSON.stringify(size),
  )
  const close = dialog.getByRole('button', { name: 'Fermer', exact: true })
  await checkReachable(close, size, 'cheats close')
  await close.tap()
  await dialog.waitFor({ state: 'detached' })
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page)
  for (const size of viewports) {
    await page.setViewportSize(size)
    await checkTavern(page, bridge, size)
    await checkChest(page, bridge, size)
    await checkCommander(page, bridge, size)
    await checkCheats(page, bridge, size)
  }
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'tavern refusal, chest reward, commander skill after waking and cheats',
  )
})
