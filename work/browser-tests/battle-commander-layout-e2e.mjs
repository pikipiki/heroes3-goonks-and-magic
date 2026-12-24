import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { battle } from './battle-controls-fixture.mjs'
import { assertInside } from './engine-bridge-fixture.mjs'
import {
  boxOf,
  boxesOf,
  eachLanguage,
  expectOnScreen,
  expectSameLine,
  isPortrait,
  settled,
  show,
} from './shell-journey.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    facts: ['Attaque', 'Défense', 'Dégâts', 'Vitesse'],
    sheet: 'Voir la fiche de Gnoll',
    portrait: 'Créature sélectionnée',
    commander: 'Chef ogre',
    tree: 'Arbre de spécialisation',
    treeRegion: /spécialisation/,
    close: 'Fermer',
  },
  en: {
    facts: ['Attack', 'Defense', 'Damage', 'Speed'],
    sheet: 'View details: Gnoll',
    portrait: 'Selected creature',
    commander: 'Ogre leader',
    tree: 'Specialization tree',
    treeRegion: /specialization/,
    close: 'Close',
  },
}
const skills = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic'].map(
  (name, id) => ({
    id,
    name,
    rank: id === 0 ? 1 : 0,
    selectable: true,
    description: name,
  }),
)
const pairs = skills.flatMap(({ id: first }) =>
  skills
    .filter(({ id: second }) => second > first)
    .map(({ id: second }) => [first, second]),
)
const abilities = pairs.map((requires, index) => ({
  id: 100 + index,
  requires,
  name: 'Special ability',
  description: 'A complete native ability description.',
  learned: false,
  selectable: false,
}))

const levelUp = (words) => ({
  ...battle,
  mode: 'dialog',
  turn: true,
  dialogKind: 'commander-level-up',
  windowToken: 7,
  rect: { x: 100, y: 50, w: 600, h: 500 },
  dialogPresentation: {
    title: 'Commander level up',
    unit: {
      name: words.commander,
      speed: 4,
      attack: 9,
      defense: 8,
      damageMin: 3,
      damageMax: 6,
      health: 60,
    },
    choices: skills.map((skill) => ({
      skillId: skill.id,
      label: skill.name,
      rect: { x: 100 + skill.id * 30, y: 200, w: 25, h: 25 },
      selectable: true,
    })),
    commanderTree: {
      skills,
      abilities,
      masterRank: 4,
      maxRank: 5,
      selectedSkill: 0,
    },
  },
})

async function checkBattlePanel({ page, bridge }, words, viewport, place) {
  const sheet = page.getByRole('button', { name: words.sheet })
  const portrait = sheet.getByLabel(words.portrait)
  const facts = words.facts.map((name) =>
    page.getByTitle(name, { exact: true }),
  )
  await settled(async () => {
    const [button, image] = await boxesOf([sheet, portrait])
    assertInside(image, button, `${place}: the portrait stays in its button`)
    const boxes = await boxesOf(facts)
    const [attack, defense, damage, speed] = boxes
    expectSameLine(attack, defense, place)
    expectSameLine(damage, speed, place)
    expect(damage.y, place).toBeGreaterThan(attack.y)
    expect(speed.bottom - attack.y, place).toBeGreaterThanOrEqual(24)
    expect(defense.right - attack.x, place).toBeGreaterThan(50)
    for (const box of boxes) {
      expect(box.x, place).toBeGreaterThanOrEqual(button.right)
      expectOnScreen(box, viewport, place)
    }
    const actions = await boxOf(page.getByRole('navigation'))
    expect(Math.abs(actions.bottom - viewport.height), place).toBeLessThan(1)
  }, place)
  await bridge.patch({ autoCombat: true })
  for (const fact of facts) await expect(fact, place).toBeVisible()
  await bridge.patch({ autoCombat: false })
}

async function checkToggle(toggle, viewport, place) {
  const box = await boxOf(toggle)
  expect(Math.min(box.width, box.height), place).toBeGreaterThanOrEqual(48)
  expectOnScreen(box, viewport, place)
  return box
}

async function checkLevelUp(page, words, viewport, place) {
  const toggle = page.getByRole('button', { name: words.tree })
  const preview = page.getByLabel(words.commander, { exact: true })
  const title = page.getByRole('heading', { level: 2 })
  await settled(async () => {
    const button = await checkToggle(toggle, viewport, place)
    const picture = await boxOf(preview)
    const values = await boxesOf(await page.getByRole('definition').all())
    expect(values, place).toHaveLength(4)
    expect(picture.width, place).toBeGreaterThan(48)
    expect(picture.height, place).toBeGreaterThanOrEqual(63)
    for (const box of [picture, ...values]) expectOnScreen(box, viewport, place)
    if (isPortrait(viewport)) return
    const heading = await boxOf(title)
    expect(heading.x, place).toBeGreaterThan(viewport.width / 2)
    expect(button.width, place).toBeGreaterThanOrEqual(heading.width - 2)
    for (const box of [picture, ...values])
      expect(box.right, place).toBeLessThanOrEqual(heading.x)
  }, place)
  for (const value of await page.getByRole('definition').all())
    await value.click({ trial: true })
  await toggle.click({ trial: true })
  await toggle.tap()
}

async function checkTree(page, words, viewport, place) {
  const tree = page.getByRole('region', { name: words.treeRegion })
  const close = page.getByRole('button', { name: words.close, exact: true })
  const title = page.getByRole('heading', { level: 2 })
  await expect(tree, place).toBeVisible()
  await expect(close, place).toHaveAttribute('aria-pressed', 'true')
  await settled(async () => {
    const button = await checkToggle(close, viewport, place)
    if (isPortrait(viewport)) return
    const [heading, region] = await boxesOf([title, tree])
    expect(heading.x, place).toBeGreaterThan(viewport.width / 2)
    expect(region.y, place).toBeLessThan(heading.bottom)
    expect(region.right, place).toBeLessThanOrEqual(heading.x)
    expect(button.width, place).toBeGreaterThanOrEqual(heading.width - 2)
  }, place)
  await close.click({ trial: true })
  if (isPortrait(viewport)) return
  await expect(
    page.getByLabel(words.commander, { exact: true }),
    `${place}: the tree leaves the preview out`,
  ).toBeHidden()
}

const settings = { 'heroes-goonk.default-battle-view': 'classic' }
await eachLanguage(
  async (scene) => {
    const { page, language } = scene
    const words = wording[language]
    for (const viewport of viewports) {
      const place = `${scene.place} ${viewport.width}x${viewport.height}`
      await page.setViewportSize(viewport)
      await show(scene, { mode: 'map', turn: true })
      await show(scene, battle)
      await checkBattlePanel(scene, words, viewport, place)
      await show(scene, levelUp(words))
      await checkLevelUp(page, words, viewport, `${place} level up`)
      await checkTree(page, words, viewport, `${place} tree`)
    }
    console.log(`PASS ${scene.place}: portrait, four facts, level up and tree`)
  },
  { settings },
)
