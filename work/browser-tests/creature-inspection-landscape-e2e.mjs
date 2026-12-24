import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  atRest,
  boxesOf,
  boxOf,
  eachLanguage,
  isPortrait,
  readableStats,
  readsLastItem,
  resize,
  sendsOnce,
  settled,
  show,
} from './shell-journey.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    creature: 'Cerbère astral',
    traits: 'Cette créature peut voler. Elle peut attaquer à distance.',
    ability: 'Capacité native',
    upgrade: 'Magog amélioré',
    improve: 'Améliorer en Magog amélioré',
    close: 'Fermer',
    abilities: 'Capacités spéciales',
  },
  en: {
    creature: 'Astral Cerberus',
    traits: 'This creature can fly. It can attack at range.',
    ability: 'Native ability',
    upgrade: 'Upgraded Magog',
    improve: 'Upgrade to Upgraded Magog',
    close: 'Close',
    abilities: 'Special abilities',
  },
}
const widestSharedColumn = 800
const fighters = 123456
const detail = 'Description complète. '.repeat(6)

function inspectionState(words, combat) {
  const upgrade = {
    id: 46,
    name: words.upgrade,
    affordable: true,
    cost: [0, 0, 0, 0, 0, 0, 300],
  }
  return {
    mode: 'creature',
    turn: true,
    resources: [100, 100, 100, 100, 100, 100, 87830],
    creatureUnit: {
      id: 45,
      name: combat ? 'Magog' : words.creature,
      count: combat ? fighters : 23,
      attack: 12,
      defense: 8,
      damageMin: 45,
      damageMax: 90,
      health: 40,
      speed: 8,
      experienceRank: 2,
      nativeFlags: { flying: true },
      shooter: true,
      inCombat: combat,
      currentHealth: 35,
      remainingShots: 11,
      remainingRetaliations: 1,
      abilities: Array.from(
        { length: 12 },
        (_empty, index) => `${words.ability} ${index + 1} : ${detail}`,
      ),
    },
    creatureUpgrades: combat ? [] : [upgrade],
  }
}

const parts = (page, words) => ({
  art: page.getByLabel(/^(Animated|Animation de) /),
  title: page.getByRole('heading', { level: 2 }),
  traits: page.getByText(words.traits, { exact: true }),
  heading: page.getByRole('heading', { name: words.abilities }),
  close: page.getByRole('button', { name: words.close, exact: true }),
  upgrade: page.getByRole('button', { name: words.improve }),
})

async function checkCount(page, place) {
  const count = page.getByText(`× ${fighters}`, { exact: true })
  await expect(count, place).toBeInViewport({ ratio: 0.99 })
  const [number, title, close] = await boxesOf([
    count,
    page.getByRole('heading', { level: 2 }),
    page.getByRole('button', { name: /^(Fermer|Close)$/ }),
  ])
  expect(number.right, place).toBeLessThanOrEqual(title.right + 1)
  expect(number.bottom, place).toBeLessThanOrEqual(title.bottom + 1)
  const clear = number.right <= close.x || number.y >= close.bottom - 1
  expect(clear, `${place}: the count is clear of the close button`).toBe(true)
}

async function checkText(page, words, combat, place) {
  const { title, traits } = parts(page, words)
  const name = combat ? `Magog × ${fighters}` : words.creature
  await expect(title, place).toHaveText(name)
  await expect(page.getByText(/ × 23$/), place).toHaveCount(combat ? 0 : 1)
  await expect(page.getByRole('heading', { name, exact: true })).toHaveCount(1)
  await expect(page.getByText(name, { exact: true }), place).toHaveCount(1)
  if (combat) await checkCount(page, place)
  await expect(traits, place).toHaveCount(1)
  await expect(page.getByText(/distance|at range/), place).toHaveCount(1)
}

async function checkPortrait(page, words, place) {
  const shown = parts(page, words)
  const [title, art, traits, heading] = await boxesOf([
    shown.title,
    shown.art,
    shown.traits,
    shown.heading,
  ])
  const { values } = await readableStats(page, place)
  expect(art.y, place).toBeGreaterThanOrEqual(title.bottom)
  expect(traits.y, place).toBeGreaterThanOrEqual(art.bottom)
  expect(heading.y, place).toBeGreaterThanOrEqual(traits.bottom)
  for (const value of values)
    expect(value.x, place).toBeGreaterThanOrEqual(art.right)
}

async function checkColumns(page, words, combat, viewport) {
  const shown = parts(page, words)
  const [title, art, traits, heading, close] = await boxesOf([
    shown.title,
    shown.art,
    shown.traits,
    shown.heading,
    shown.close,
  ])
  const { labels, values } = await readableStats(page, 'Statistics')
  const last = Math.max(...values.map(({ bottom }) => bottom))
  expect(art.height, 'Useful artwork').toBeGreaterThanOrEqual(64)
  expect(title.y, 'Name below commands').toBeGreaterThanOrEqual(
    close.bottom - 1,
  )
  expect(heading.y, 'Abilities below values').toBeGreaterThanOrEqual(last)
  for (const box of [...labels, ...values, traits, heading, title])
    expect(box.x, 'Text beside artwork').toBeGreaterThanOrEqual(art.right)
  const underName = combat && viewport.width >= widestSharedColumn
  if (underName) {
    expect(traits.x, 'Traits under the name').toBeGreaterThanOrEqual(
      title.x - 5,
    )
    expect(traits.y, 'Traits under the name').toBeGreaterThanOrEqual(
      title.bottom - 1,
    )
    for (const box of [...values, heading])
      expect(box.right, 'Middle column').toBeLessThanOrEqual(traits.x)
  } else {
    expect(traits.y, 'Traits below values').toBeGreaterThanOrEqual(last)
    expect(heading.y, 'Abilities last').toBeGreaterThanOrEqual(traits.bottom)
  }
  if (combat) return
  const upgrade = await boxOf(shown.upgrade)
  for (const box of [...values, traits, heading])
    expect(box.right, 'Middle column').toBeLessThanOrEqual(upgrade.x)
  expect(title.right, 'Name in the rail').toBeGreaterThan(upgrade.x)
}

const almostWhole = 0.97

async function checkStats(page, combat, place) {
  const values = page.getByRole('definition')
  await expect(values, place).toHaveCount(combat ? 8 : 5)
  for (const value of await values.all()) {
    await value.scrollIntoViewIfNeeded()
    await expect(value, place).toBeInViewport({ ratio: almostWhole })
  }
}

async function checkCommands({ page, bridge }, words, combat, viewport) {
  const { close, upgrade } = parts(page, words)
  if (!combat) {
    await upgrade.click({ trial: true })
    if (!isPortrait(viewport)) {
      const box = await boxOf(upgrade)
      expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(48)
      await sendsOnce(bridge, 59, () => upgrade.tap())
    }
  }
  await sendsOnce(bridge, 43, () => close.tap())
}

async function checkSheet(scene, combat, viewport) {
  const { page, language } = scene
  const words = wording[language]
  const place = `${scene.place} ${combat ? 'combat' : 'upgrade'} ${viewport.width}`
  const check = async (portrait) =>
    settled(
      () =>
        portrait
          ? checkPortrait(page, words, place)
          : checkColumns(page, words, combat, viewport),
      place,
    )
  await page.setViewportSize(viewport)
  await show(scene, { mode: 'map', turn: true })
  await show(scene, inspectionState(words, combat))
  await checkText(page, words, combat, place)
  await check(isPortrait(viewport))
  if (!isPortrait(viewport))
    for (const value of await page.getByRole('definition').all())
      await expect(value, place).toBeInViewport({ ratio: almostWhole })
  await checkStats(page, combat, place)
  await readsLastItem(page.getByRole('listitem').getByText(/ 12 : /), place)
  if (viewport.width === 716) {
    await resize(scene, { width: 390, height: 844 })
    await check(true)
    await resize(scene, viewport)
    await parts(page, words).traits.scrollIntoViewIfNeeded()
    await atRest(scene)
    await check(false)
  }
  await checkCommands(scene, words, combat, viewport)
}

await eachLanguage(async (scene) => {
  for (const viewport of viewports)
    for (const combat of [false, true])
      await checkSheet(scene, combat, viewport)
  console.log(`PASS ${scene.place}: inspection at five sizes`)
})
