import { readFileSync } from 'node:fs'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  boxOf,
  eachLanguage,
  resize,
  sendsOnce,
  settled,
  show,
} from './shell-journey.mjs'

const portrait = { width: 430, height: 873 }
const landscape = { width: 932, height: 430 }
const tablet = { width: 1024, height: 768 }
const content = new URL('../../mod/goonk/Content/config/', import.meta.url)
const readConfig = (name) =>
  JSON.parse(readFileSync(new URL(name, content), 'utf8'))
const creatures = readConfig('creatures.json')
const roster = readConfig('faction.json').goonk.town.creatures
const wording = {
  fr: {
    details: 'Fiche',
    close: 'Fermer',
    baseForm: 'Bobope',
    evolvedForm: 'Bobope, Alchimiste acide',
  },
  en: {
    details: 'Details',
    close: 'Close',
    baseForm: 'Bobope',
    evolvedForm: 'Bobope, Acid Alchemist',
  },
}
const gold = /^rgb\((237, 202, 132|255, 225, 138)\)$/

function creatureEntry(key, level, rank) {
  const source = creatures[key]
  return {
    id: level * 4 + rank,
    key: '',
    icon: '',
    level,
    rank,
    count: 12,
    built: rank < 2,
    requiredBuilding: '{Final sanctuary}',
    name: source.name.singular,
    cost: [0, 0, 0, 0, 0, 0, rank === 2 ? 300 : 90, 0],
    attack: source.attack,
    defense: source.defense,
    health: source.hitPoints,
    speed: source.speed,
    damageMin: source.damage.min,
    damageMax: source.damage.max,
  }
}

const hall = {
  mode: 'fort',
  dialogTitle: 'Town creatures',
  day: 1,
  turn: true,
  resources: [50, 50, 50, 50, 50, 50, 118300, 50],
  armies: [],
  buildings: [],
  fortRows: [],
  previewUnits: [],
  fortFamilies: roster.map((keys, level) => ({
    level,
    count: 12,
    variants: keys.map((key, rank) => creatureEntry(key, level, rank)),
  })),
}
const tier = 4
const [chosen, evolved] = hall.fortFamilies[tier].variants
const form = (page, name) =>
  page
    .getByRole('dialog')
    .getByRole('button')
    .filter({ has: page.getByText(name, { exact: true }) })

async function tierOffset(page) {
  const title = page.getByRole('heading', { name: new RegExp(`${tier + 1}$`) })
  const list = page.getByLabel(
    /^(Creature evolution families|Formes de créatures)$/,
  )
  const next = page.getByRole('heading', { name: new RegExp(`${tier + 2}$`) })
  const [heading, frame, following] = [
    await boxOf(title),
    await boxOf(list),
    await boxOf(next),
  ]
  return (heading.y - frame.y) / (following.y - heading.y)
}

const keepsOffset = (page, before, place) =>
  settled(async () => {
    const drift = Math.abs((await tierOffset(page)) - before)
    expect(drift, place).toBeLessThan(0.02)
  }, place)

async function openDetails(scene, words, doubleTap) {
  const { page, bridge } = scene
  const [, creature] = await sendsOnce(bridge, 42, async () => {
    if (doubleTap) {
      await form(page, words.baseForm).tap()
      return form(page, words.baseForm).tap()
    }
    return page.getByRole('button', { name: words.details }).tap()
  })
  expect(creature).toBe(chosen.id)
}

async function checkScroll(scene, { viewport, doubleTap, rotated }) {
  const { page, bridge, language } = scene
  const place = `${scene.place} ${viewport.width}`
  const words = wording[language]
  await page.setViewportSize(viewport)
  await show(scene, { mode: 'map', turn: true })
  await show(scene, hall)
  await form(page, words.baseForm).scrollIntoViewIfNeeded()
  await form(page, words.baseForm).tap()
  await page.clock.runFor(500)
  await bridge.clear()
  await form(page, words.evolvedForm).tap()
  const early = { id: 899, name: 'Earlier native preview', count: 7 }
  await bridge.replace({ ...hall, recruitUnit: early })
  await expect
    .poll(() => bridge.commands(60).map(([, , creature]) => creature))
    .toContain(evolved.id)
  await bridge.settle()
  await form(page, words.baseForm).tap()
  await page.clock.runFor(500)
  await expect(
    page.getByRole('heading', { name: / 1$/, level: 3 }),
    `${place}: the roster is scrolled`,
  ).not.toBeInViewport()
  const before = await tierOffset(page)
  for (const id of [900, 901]) {
    const recruitUnit = { id, name: 'Native preview', count: id }
    await show(scene, { ...hall, recruitUnit })
    await keepsOffset(page, before, `${place}: a preview keeps the scroll`)
  }
  await openDetails(scene, words, doubleTap)
  await show(scene, { ...hall, mode: 'creature', creatureUnit: chosen })
  await expect(form(page, words.baseForm)).toHaveCount(0)
  if (rotated) await resize(scene, rotated)
  const close = page.getByRole('button', { name: words.close, exact: true })
  await sendsOnce(bridge, 43, () => close.tap())
  await show(scene, hall)
  await keepsOffset(page, before, `${place}: closing restores the tier`)
  await expect(form(page, words.baseForm)).toHaveAttribute(
    'aria-pressed',
    'true',
  )
}

async function expectGoldSelection(selected, other) {
  await expect(selected).toHaveAttribute('aria-pressed', 'true')
  await expect(other).toHaveAttribute('aria-pressed', 'false')
  await expect(selected).toHaveCSS('border-top-color', gold)
  await expect(selected).toHaveCSS('border-image-source', 'none')
  await expect(selected).toHaveCSS('box-shadow', /inset/)
  await expect(other).not.toHaveCSS('box-shadow', /inset/)
}

async function checkSelections(scene) {
  const { page } = scene
  const spell = (id, name) => ({
    id,
    level: 1,
    name,
    description: name,
    x: 0,
    y: 0,
  })
  const spells = [spell(1, 'Magic Arrow'), spell(2, 'Haste')]
  const mageGuild = { town: 1, levels: 5, built: 5, spells }
  await show(scene, { ...hall, mode: 'mage-guild', mageGuild })
  const choices = page.getByRole('region', { name: / 1$/ }).getByRole('button')
  await choices.nth(1).tap()
  await expectGoldSelection(choices.nth(1), choices.nth(0))
  const previewUnits = hall.fortFamilies[tier].variants.map((unit, index) => ({
    ...unit,
    upgradeRank: index + 1,
    preview: { x: index * 60, y: 0, w: 50, h: 50 },
  }))
  await show(scene, {
    ...hall,
    mode: 'recruit',
    turn: false,
    recruitUnit: previewUnits[1],
    recruitAmount: 0,
    recruitMaximum: 0,
    previewUnits,
  })
  const variants = page
    .getByRole('group', {
      name: /^(Creatures and evolutions|Créatures et évolutions)$/,
    })
    .getByRole('button')
  await expect(variants).toHaveCount(3)
  await expectGoldSelection(variants.nth(1), variants.nth(0))
}

await eachLanguage(async (scene) => {
  await scene.page.clock.install()
  await checkScroll(scene, { viewport: portrait })
  await checkScroll(scene, { viewport: landscape, doubleTap: true })
  await checkScroll(scene, {
    viewport: { width: 768, height: 1024 },
    rotated: tablet,
  })
  for (const viewport of [portrait, landscape, tablet]) {
    await scene.page.setViewportSize(viewport)
    await checkSelections(scene)
  }
  console.log(`PASS ${scene.place}: kept scroll and gold selections`)
})
