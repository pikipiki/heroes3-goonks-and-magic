import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { expectClass } from './engine-bridge-fixture.mjs'
import {
  boxOf,
  boxesOf,
  centre,
  eachLanguage,
  expectAcross,
  sendsOnce,
  settled,
  show,
} from './shell-journey.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 430, height: 932 },
  { width: 932, height: 430 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    creature: 'Suzerain hobgobelin',
    recruitAll: 'Tout recruter',
    pending: 'Recrutement…',
    receipt: 'Créatures recrutées',
    question: 'Recruter toutes les créatures',
    note: /^Consulte les créatures recrutées/,
    traits: /sol.*corps à corps/,
    close: 'Fermer',
    price: /^Coût (total|unitaire)$/,
    more: 'Augmenter la quantité',
    empty: 'Aucune capacité spéciale.',
  },
  en: {
    creature: 'Hobgoblin Overlord',
    recruitAll: 'Recruit all',
    pending: 'Recruiting…',
    receipt: 'Recruited creatures',
    question: 'Recruit all creatures',
    note: /^Review the recruited creatures/,
    traits: /ground.*melee/,
    close: 'Close',
    price: /^(Total|Unit) cost$/,
    more: 'Increase quantity',
    empty: 'No special abilities.',
  },
}
const tiers = Array.from({ length: 8 }, (_empty, level) => level)
const fallbackWait = 800

function hallState(name, recruited = 0) {
  const family = (level) => {
    const count = 15 - level - recruited
    const variant = (rank) => ({
      id: level * 3 + rank,
      key: '',
      icon: '',
      level,
      rank,
      count,
      built: true,
      name,
      cost: [1, 0, 0, 0, 0, 0, 70],
      attack: 6,
      defense: 4,
      damageMin: 1,
      damageMax: 2,
      health: 5,
      speed: 8,
    })
    return { level, count, variants: [0, 1, 2].map(variant) }
  }
  return {
    mode: 'fort',
    turn: true,
    day: 1,
    resources: [400, 400, 400, 400, 400, 400, 399500, 400],
    armies: [],
    buildings: [],
    fortFamilies: tiers.map(family),
  }
}

async function checkHall(page, words, viewport, place) {
  const detail = page.getByRole('region', { name: /recruitment|créature/i })
  await settled(async () => {
    const [title, price, more, action] = await boxesOf([
      detail.getByRole('heading', { level: 3 }),
      detail.getByLabel(words.price),
      detail.getByRole('button', { name: words.more }),
      detail.getByRole('button', { name: words.recruitAll }),
    ])
    const labels = await boxesOf(await detail.getByRole('term').all())
    const values = await boxesOf(await detail.getByRole('definition').all())
    expect(values).toHaveLength(5)
    for (const [index, value] of values.entries()) {
      expect(labels[index].bottom, place).toBeLessThanOrEqual(value.y + 1)
      expect(value.bottom, place).toBeLessThanOrEqual(more.y + 1)
    }
    expect(title.bottom, place).toBeLessThanOrEqual(more.y + 1)
    expect(price.bottom, place).toBeLessThanOrEqual(more.y + 1)
    expect(more.bottom, place).toBeLessThanOrEqual(action.y + 1)
    expect(action.bottom, place).toBeLessThanOrEqual(viewport.height + 1)
    expectAcross(action, viewport, place)
  }, place)
}

async function startBatch({ page, bridge }, words) {
  await page.getByRole('button', { name: words.recruitAll }).tap()
  await expect(
    page.getByRole('heading', { name: words.question }),
  ).toBeVisible()
  const confirm = page.getByRole('button', { name: words.recruitAll })
  const { left, top } = centre(await boxOf(confirm))
  const pending = page.getByRole('button', { name: words.pending })
  await sendsOnce(bridge, 53, async () => {
    await confirm.tap()
    await expect(pending).toBeDisabled()
    await page.touchscreen.tap(left, top)
    await page.mouse.click(left, top)
  })
  await expect(pending).toHaveAttribute('aria-busy', 'true')
}

async function closeReceipt({ page, bridge }, words) {
  const receipt = page.getByRole('heading', { name: words.receipt })
  await expect(receipt).toBeVisible()
  await expectClass(
    page.getByRole('article').first(),
    'MuiPaper-root',
    'The receipt uses the shared card',
  )
  await expect(page.getByText(words.note)).toBeVisible()
  await page.getByRole('button', { name: words.close, exact: true }).tap()
  await expect(receipt).toHaveCount(0)
  const form = page.getByRole('button', { name: words.creature }).first()
  await form.click({ trial: true })
  assert.deepEqual(bridge.errors, [])
}

async function checkBatches(scene, words) {
  for (const recruited of [1, 2, 3]) {
    await startBatch(scene, words)
    await scene.bridge.replace(hallState(words.creature, recruited))
    await closeReceipt(scene, words)
  }
  await startBatch(scene, words)
  await scene.page.clock.runFor(fallbackWait)
  await expect(
    scene.page.getByRole('heading', { name: words.question }),
  ).toBeVisible()
  await expect(
    scene.page.getByRole('heading', { name: words.receipt }),
  ).toHaveCount(0)
  await closeReceipt(scene, words)
}

async function checkMeleeSheet(scene, words) {
  const { page } = scene
  const [family] = hallState(words.creature).fortFamilies
  const creatureUnit = {
    ...family.variants[0],
    name: 'Hell Hound',
    count: 2,
    shooter: false,
    nativeFlags: { flying: false },
    description: '',
    abilities: [],
  }
  const upgrade = {
    id: 90,
    name: 'Cerberus',
    affordable: true,
    cost: [0, 0, 0, 0, 0, 0, 90],
  }
  const state = {
    ...hallState(words.creature),
    mode: 'creature',
    creatureUnit,
    creatureUpgrades: [upgrade],
  }
  await show(scene, state)
  await expect(page.getByText(words.traits)).toBeVisible()
  await expect(page.getByText(words.empty)).toBeVisible()
  await expect(page.getByText(/ × 2$/)).toBeVisible()
  const abilities = ['No enemy retaliation.', 'Three-headed attack.']
  const description = 'Description complete'
  await show(scene, {
    ...state,
    creatureUnit: { ...creatureUnit, abilities, description },
  })
  const listed = page.getByRole('dialog').getByRole('listitem')
  await expect(
    listed.filter({ hasNot: page.getByRole('img') }).filter({
      hasNotText: /^\d[\d\s,]*$/,
    }),
  ).toHaveCount(abilities.length)
  await expect(page.getByText(description)).toHaveCount(1)
}

await eachLanguage(async (scene) => {
  const { page, language } = scene
  const words = wording[language]
  await page.clock.install()
  for (const viewport of viewports) {
    const place = `${scene.place} ${viewport.width}x${viewport.height}`
    await page.setViewportSize(viewport)
    await show(scene, hallState(words.creature))
    await checkHall(page, words, viewport, place)
    await checkBatches(scene, words)
    await checkMeleeSheet(scene, words)
  }
  console.log(`PASS ${scene.place}: 24 batch purchases and melee details`)
})
