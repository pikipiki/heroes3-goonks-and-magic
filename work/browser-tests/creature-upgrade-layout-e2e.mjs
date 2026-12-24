import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  boxesOf,
  boxOf,
  eachLanguage,
  expectAcross,
  expectSameLine,
  isPortrait,
  readsLastItem,
  resize,
  sendsOnce,
  settled,
} from './shell-journey.mjs'

const portrait = { width: 430, height: 873 }
const landscape = { width: 932, height: 430 }
const unit = { id: 1, name: 'Goonk', count: 12 }
const upgradeState = {
  mode: 'creature',
  turn: true,
  creatureUnit: unit,
  creatureUpgrades: Array.from({ length: 4 }, (_empty, index) => ({
    id: index + 2,
    name: `Evolution ${index + 1}`,
    affordable: true,
    cost: [0, 0, 0, 0, 0, 0, 100 + index * 20],
  })),
}
const wording = {
  fr: {
    description: 'Une créature aguerrie du bastion.',
    ability: 'Une explication complète de cette capacité spéciale.',
  },
  en: {
    description: 'A veteran creature of the Stronghold.',
    ability: 'A detailed explanation for this special ability.',
  },
}
const behemothState = ({ description, ability }) => ({
  mode: 'creature',
  day: 1,
  resources: [20, 10, 20, 10, 10, 10, 10000, 0],
  turn: true,
  creatureUnit: {
    ...unit,
    name: 'Ancestral Behemoth',
    attack: 35,
    defense: 35,
    damageMin: 45,
    damageMax: 75,
    health: 600,
    speed: 14,
    description,
    abilities: Array.from(
      { length: 14 },
      (_empty, index) => `{${index + 1}} ${`${ability} `.repeat(3)}`,
    ),
  },
  creatureUpgrades: [],
})
const recruitState = {
  mode: 'recruit',
  turn: true,
  recruitUnit: unit,
  recruitAmount: 1,
  recruitMaximum: 12,
  previewUnits: Array.from({ length: 3 }, (_empty, index) => ({
    id: index + 1,
    name: `Family ${index}`,
    preview: { x: index * 50, y: 0, w: 50, h: 50 },
  })),
}
const artwork = (page) => page.getByLabel(/^(Animated|Animation de) /)
const closeButton = (page) =>
  page.getByRole('button', { name: /^(Fermer|Close)$/ })

async function checkUpgradeGrid(page, viewport, place) {
  const upgrades = page.getByRole('article')
  await settled(async () => {
    const boxes = await boxesOf(await upgrades.all())
    expect(boxes).toHaveLength(4)
    const [first, second, third] = boxes
    if (isPortrait(viewport)) {
      expectSameLine(first, second, place)
      expect(third.y, place).toBeGreaterThan(first.y)
      expect(third.x, place).toBeCloseTo(first.x)
    } else {
      const art = await boxOf(artwork(page))
      for (const [index, box] of boxes.entries()) {
        expect(box.x, place).toBeGreaterThan(art.right)
        expect(box.x, place).toBeCloseTo(first.x)
        if (index)
          expect(box.y, place).toBeGreaterThanOrEqual(boxes[index - 1].bottom)
      }
    }
    for (const box of boxes) expectAcross(box, viewport, place)
  }, place)
  for (const upgrade of await upgrades.all())
    await upgrade.getByRole('button').click({ trial: true })
}

async function checkUpgrades({ page, bridge, place }) {
  await bridge.replace(upgradeState)
  for (const viewport of [
    portrait,
    landscape,
    { width: 568, height: 320 },
    portrait,
  ]) {
    await resize({ page, bridge }, viewport)
    await checkUpgradeGrid(page, viewport, `${place} ${viewport.width}`)
    await expect(closeButton(page)).toHaveCount(1)
    await expect(page.getByRole('button', { name: /Retour|Back/ })).toHaveCount(
      0,
    )
    await sendsOnce(bridge, 43, () => closeButton(page).tap())
  }
  await closeButton(page).focus()
  await sendsOnce(bridge, 43, () => page.keyboard.press('Enter'))
  await bridge.replace({ mode: 'dialog' })
  await expect(artwork(page)).toHaveCount(0)
}

async function checkDescription({ page, bridge, language, place }) {
  const words = wording[language]
  await bridge.replace(behemothState(words))
  const description = page.getByText(words.description)
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
    { width: 568, height: 320 },
  ]) {
    const where = `${place} details ${viewport.width}`
    await resize({ page, bridge }, viewport)
    await expect(page.getByRole('article')).toHaveCount(0)
    let art
    await settled(async () => {
      art = await boxOf(artwork(page))
      const stats = await boxOf(page.getByRole('term').first())
      const text = await boxOf(description)
      expect(Math.min(art.width, art.height), where).toBeGreaterThan(70)
      expect(stats.x, where).toBeGreaterThanOrEqual(art.right)
      if (!isPortrait(viewport)) return
      expect(text.y, where).toBeGreaterThanOrEqual(art.bottom)
      expect(text.width, where).toBeGreaterThan(viewport.width * 0.85)
    }, where)
    await readsLastItem(page.getByText(words.ability), where)
    assert.deepEqual(await boxOf(artwork(page)), art, 'Only the text scrolls')
    await description.scrollIntoViewIfNeeded()
  }
}

async function checkVariants({ page, bridge, place }) {
  await bridge.replace(recruitState)
  const variants = page.getByRole('button', { name: /^Family/ })
  for (const viewport of [portrait, landscape]) {
    await resize({ page, bridge }, viewport)
    await settled(async () => {
      const boxes = await boxesOf(await variants.all())
      expect(boxes).toHaveLength(3)
      for (const box of boxes) expectAcross(box, viewport, place)
      const [first, second, third] = boxes
      if (isPortrait(viewport)) {
        expectSameLine(first, second, place)
        expect(third.y, place).toBeGreaterThanOrEqual(first.bottom)
        expect(third.right - third.x).toBeCloseTo(second.right - first.x)
      } else for (const box of boxes) expect(box.x, place).toBeCloseTo(first.x)
    }, place)
    for (const variant of await variants.all())
      await variant.click({ trial: true })
  }
}

await eachLanguage(async (scene) => {
  await checkUpgrades(scene)
  await checkDescription(scene)
  await checkVariants(scene)
  console.log(`PASS ${scene.place}: upgrades, creature details and variants`)
})
