import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { expectClass } from './engine-bridge-fixture.mjs'
import {
  boxOf,
  boxesOf,
  eachLanguage,
  expectOnScreen,
  isPortrait,
  readableStats,
  readsLastItem,
  sendsOnce,
  settled,
  show,
} from './shell-journey.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 430, height: 932 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    creature: 'Élémentaire de l’Air',
    ability: 'Capacité spéciale',
    detail: 'Description de la capacité complète.',
    empty: 'Aucune capacité spéciale.',
    back: 'Retour',
    close: 'Fermer',
  },
  en: {
    creature: 'Air Elemental',
    ability: 'Special ability',
    detail: 'Complete ability description.',
    empty: 'No special abilities.',
    back: 'Back',
    close: 'Close',
  },
}

const unitFor = (words) => ({
  id: 127,
  name: words.creature,
  count: 6,
  attack: 9,
  defense: 9,
  damageMin: 45,
  damageMax: 90,
  health: 25,
  speed: 7,
  cost: [0, 0, 0, 0, 0, 0, 250],
  nativeFlags: { flying: false },
  abilities: Array.from(
    { length: 14 },
    (_empty, index) => `${words.ability} ${index + 1} : ${words.detail}`,
  ),
})

const purchaseState = (unit, variantCount) => ({
  mode: 'recruit',
  turn: true,
  day: 1,
  resources: [9999, 9999, 9999, 9999, 9999, 9999, 9999999],
  recruitUnit: unit,
  recruitAmount: 6,
  recruitMaximum: 6,
  previewUnits: Array.from({ length: variantCount }, (_empty, index) => ({
    ...unit,
    id: 127 + index,
    upgradeRank: index + 1,
  })),
})

const parts = (page, words) => ({
  art: page.getByLabel(/^(Animated|Animation de) /),
  title: page.getByRole('heading', { level: 2 }),
  stock: page.getByRole('article').nth(0),
  price: page.getByRole('article').nth(1),
  gold: page.getByRole('article').nth(1).getByText('250', { exact: true }),
  quantity: page.getByRole('spinbutton'),
  slider: page.getByRole('slider'),
  total: page.getByRole('paragraph').filter({ hasText: /^Total/ }),
  actions: page.getByRole('navigation').getByRole('button'),
  close: page.getByRole('button', { name: words.close, exact: true }),
})

async function checkPrices(page, words, viewport, place) {
  const shown = parts(page, words)
  const { art, title, stock, price, gold, quantity, slider, total } = shown
  await settled(async () => {
    const [stockBox, priceBox, goldBox, quantityBox, thumb, totalBox] =
      await boxesOf([stock, price, gold, quantity, slider, total])
    const [action] = await boxesOf(await shown.actions.all())
    for (const box of [stockBox, priceBox, goldBox, quantityBox, thumb])
      expectOnScreen(box, viewport, place)
    expectOnScreen(totalBox, viewport, place)
    expect(goldBox.right, place).toBeLessThanOrEqual(priceBox.right + 1)
    expect(goldBox.x, place).toBeGreaterThanOrEqual(priceBox.x)
    expect(thumb.x - quantityBox.right, place).toBeGreaterThan(8)
    const region = priceBox.right - stockBox.x
    expect(region, place).toBeGreaterThan(70)
    for (const box of [stockBox, priceBox, quantityBox, thumb, totalBox])
      expect(box.bottom, place).toBeLessThanOrEqual(action.y + 1)
    if (isPortrait(viewport)) {
      const artBox = await boxOf(art)
      expect(region, place).toBeGreaterThan(viewport.width * 0.8)
      expect(thumb.right - quantityBox.x).toBeGreaterThan(viewport.width * 0.8)
      expect(artBox.height, place).toBeGreaterThanOrEqual(128)
    } else {
      const titleBox = await boxOf(title)
      const menu = await boxOf(
        page.getByRole('button', { name: 'Menu' }).last(),
      )
      expect(titleBox.y, place).toBeGreaterThanOrEqual(menu.bottom - 1)
      expect(titleBox.bottom, place).toBeLessThanOrEqual(stockBox.y + 1)
    }
  }, place)
  for (const locator of [stock, price]) {
    await expectClass(locator, 'MuiPaper-root', place)
    await locator.click({ trial: true })
  }
  await gold.click({ trial: true })
  await expect(shown.actions, place).toHaveCount(3)
  for (const action of await shown.actions.all())
    await action.click({ trial: true })
}

async function checkEmptyQuantity(scene, words, state, place) {
  const { quantity, slider } = parts(scene.page, words)
  const full = await boxOf(slider)
  await show(scene, { ...state, recruitAmount: 0, recruitMaximum: 0 })
  await expect(slider, place).toHaveValue('0')
  await expect(slider, place).toHaveAttribute('max', '0')
  await settled(async () => {
    const [input, thumb] = await boxesOf([quantity, slider])
    expect(thumb.x, place).toBeLessThan(full.x)
    expect(thumb.x - input.right, place).toBeGreaterThanOrEqual(8)
    expect(thumb.x - input.right, place).toBeLessThan(thumb.width * 2)
  }, place)
}

async function checkVariants(page, place) {
  await settled(() => readableStats(page, place), place)
  for (const value of await page.getByRole('definition').all()) {
    await expect(value, place).toBeInViewport({ ratio: 0.99 })
    await value.click({ trial: true, timeout: 4000 })
  }
  const selected = page
    .getByRole('group')
    .getByRole('button', { pressed: true })
  await expect(selected, place).toHaveCount(1)
  await expect(selected, place).toHaveAccessibleName(/^[\p{L}’ ]+ I$/u)
}

async function checkInspection(scene, words, unit, viewport, place) {
  const { page } = scene
  await show(scene, {
    ...purchaseState(unit, 1),
    mode: 'creature',
    creatureUnit: unit,
    creatureUpgrades: [],
  })
  const { art, title, close, quantity, slider } = parts(page, words)
  await expect(quantity, place).toHaveCount(0)
  await expect(slider, place).toHaveCount(0)
  await expect(
    page.getByRole('navigation', { includeHidden: true }),
    `${place}: the commands return to the shell`,
  ).toHaveCount(1)
  await expect(page.getByRole('dialog').getByRole('navigation')).toHaveCount(0)
  if (isPortrait(viewport)) return
  await settled(async () => {
    const [artBox, titleBox, closeBox] = await boxesOf([art, title, close])
    const { values } = await readableStats(page, place)
    const heading = await boxOf(page.getByRole('heading', { level: 4 }))
    for (const box of [...values, heading, titleBox])
      expect(box.x, place).toBeGreaterThanOrEqual(artBox.right)
    for (const value of values)
      expect(value.bottom, place).toBeLessThanOrEqual(heading.y)
    expect(titleBox.y, place).toBeGreaterThanOrEqual(closeBox.bottom - 1)
  }, place)
}

async function checkPurchase(scene, viewport, variantCount) {
  const { page, bridge, language } = scene
  const words = wording[language]
  const unit = unitFor(words)
  const state = purchaseState(unit, variantCount)
  const place = `${scene.place} ${viewport.width} variants ${variantCount}`
  await page.setViewportSize(viewport)
  await show(scene, { mode: 'map', turn: true })
  await show(scene, state)
  await checkPrices(page, words, viewport, place)
  await readsLastItem(page.getByText(words.detail), place)
  await checkEmptyQuantity(scene, words, state, place)
  if (variantCount === 3) await checkVariants(page, place)
  const plain = { ...unit, abilities: [], description: '' }
  await show(scene, { ...state, recruitUnit: plain })
  await expect(page.getByText(words.empty), place).toHaveCount(1)
  await expect(page.getByText(words.empty), place).toBeVisible()
  const back = page.getByRole('button', { name: words.back, exact: true })
  await sendsOnce(bridge, 33, () => back.tap())
  await checkInspection(scene, words, unit, viewport, place)
}

await eachLanguage(async (scene) => {
  for (const viewport of viewports)
    for (const variantCount of [1, 3])
      await checkPurchase(scene, viewport, variantCount)
  console.log(`PASS ${scene.place}: purchase and inspection at six sizes`)
})
