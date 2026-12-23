import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  expectClass,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { restingBox } from './touch-gestures.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-tree-layout'
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
const words = {
  fr: {
    tree: /^Arbre de sp/,
    mastery: '2/6 compétences Maître',
    filter: 'Filtrer les capacités',
    speed: 'Vitesse',
    all: 'Toutes les capacités',
    ability: 'Attaque + Vitesse Disponible',
    states: /^(Disponible|Acquise|Verrouillée|Débloquée)$/,
    confirm: /^Valider/,
    close: 'Fermer',
  },
  en: {
    tree: /pecialization tree$/,
    mastery: '2/6 Master skills',
    filter: 'Filter abilities',
    speed: 'Speed',
    all: 'All abilities',
    ability: 'Attack + Speed Available',
    states: /^(Available|Learned|Locked|Unlocked)$/,
    confirm: /^Confirm/,
    close: 'Close',
  },
}
const skills = ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic'].map(
  (name, index) => ({
    id: index,
    name,
    rank: index === 0 || index === 4 ? 4 : 0,
    selectable: true,
    description: name,
  }),
)
const pairs = skills.flatMap((left) =>
  skills.slice(left.id + 1).map((right) => [left.id, right.id]),
)
const abilities = pairs.map((requires, index) => ({
  id: 100 + index,
  requires,
  description:
    'A native ability with a complete description, including its exact effect.',
  learned: index === 0,
  selectable: requires.join() === '0,4',
}))
const choices = skills.map((skill) => ({
  skillId: skill.id,
  label: skill.name,
  rect: { x: 100 + skill.id * 30, y: 200, w: 25, h: 25 },
  selectable: true,
}))
const levelUp = (selectedSkill) => ({
  mode: 'dialog',
  turn: true,
  dialogKind: 'commander-level-up',
  rect: { x: 100, y: 50, w: 600, h: 500 },
  dialogPresentation: {
    title: 'Commander level up',
    choices,
    commanderTree: {
      skills,
      abilities,
      masterRank: 4,
      maxRank: 5,
      selectedSkill,
    },
  },
})
mkdirSync(output, { recursive: true })

function createJourney(page, bridge, text) {
  const dialog = page.getByRole('dialog')
  const tree = dialog.getByRole('region', { name: text.tree })
  return {
    page,
    bridge,
    text,
    dialog,
    tree,
    items: tree.getByRole('button', { name: / \+ / }),
    ability: tree.getByRole('button', { name: text.ability }),
    details: tree.getByRole('region', { name: text.ability }),
    ratings: tree.getByRole('img', { name: / : \d\/\d$/, includeHidden: true }),
    mastery: tree.getByRole('button', { name: text.mastery }),
    confirm: dialog.getByRole('button', { name: text.confirm }),
    toggle: dialog.getByRole('button', { name: text.close, exact: true }),
    choose: async (name) => {
      await dialog.getByRole('combobox', { name: text.filter }).tap()
      await page.getByRole('option', { name }).tap()
      await page.getByRole('listbox').waitFor({ state: 'hidden' })
    },
  }
}

async function checkStructure({ tree, items, ratings, text }) {
  assert.equal(await items.count(), 15)
  assert.equal(
    await ratings.count(),
    36,
    'Two prerequisites per ability and six mastery rows',
  )
  for (const item of await items.all()) {
    await expectClass(
      item,
      'MuiAccordionSummary-root',
      'Abilities use MUI accordions',
    )
    await expectClass(
      item.getByText(text.states),
      'MuiChip-label',
      'States use MUI chips',
    )
  }
  for (const rating of await ratings.all())
    await expectClass(rating, 'MuiRating-root', 'Ranks use MUI ratings')
  const frame = await tree.boundingBox()
  for (const item of await items.all()) {
    const box = await item.boundingBox()
    assertInside(
      { ...box, y: 0, height: 0 },
      { ...frame, y: 0, height: 0 },
      'No horizontal overflow',
    )
  }
}

async function openMastery({ page, tree, mastery, text }, picture) {
  await mastery.scrollIntoViewIfNeeded()
  await page.screenshot({ path: path.join(output, picture) })
  await mastery.tap()
  const rows = tree.getByRole('region', { name: text.mastery })
  await rows.waitFor()
  assert.equal(await rows.getByRole('img', { name: / : \d\/5$/ }).count(), 6)
  await mastery.tap()
  await rows.waitFor({ state: 'hidden' })
}

async function checkControls({ toggle, confirm }, size) {
  for (const control of [toggle, confirm]) {
    const box = await control.boundingBox()
    assert(box.width >= 44 && box.height >= 44)
    assertInside(box, { x: 0, y: 0, ...size }, 'Tree actions stay reachable')
    await control.tap({ trial: true })
  }
}

async function chooseAbility({
  page,
  bridge,
  items,
  ability,
  details,
  text,
  choose,
}) {
  await choose(text.speed)
  assert.equal(await items.count(), 5)
  await choose(text.all)
  assert.equal(await items.count(), 15)
  await bridge.clear()
  if ((await ability.getAttribute('aria-expanded')) !== 'true')
    await ability.tap()
  await details.waitFor()
  await bridge.settle()
  assert.deepEqual(
    [...bridge.commands(), ...bridge.pointers()],
    [],
    'Inspection does not dispatch a native choice',
  )
  await details.getByRole('button').tap()
  await bridge.lastCommand([96, 103])
  const before = await restingBox(ability, bridge)
  await bridge.replace(levelUp(103))
  assert.equal(
    await ability.getAttribute('aria-expanded'),
    'true',
    'Native pending choice remains open',
  )
  const after = await restingBox(ability, bridge)
  assert(
    Math.abs(after.y - before.y) <= 2,
    'Native choice refresh preserves the scroll position ' +
      JSON.stringify({ before, after }),
  )
  await bridge.replace(levelUp(0))
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      viewport: sizes[1],
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    const journey = createJourney(page, bridge, words[language])
    await bridge.replace(levelUp(0))
    await journey.dialog
      .getByRole('button', { name: words[language].tree })
      .tap()
    for (const size of sizes) {
      await page.setViewportSize(size)
      await journey.tree.waitFor()
      await checkStructure(journey)
      if (size.width === 320)
        await openMastery(journey, `${name}-${language}-top.png`)
      await checkControls(journey, size)
      await chooseAbility(journey)
      await page.screenshot({
        path: path.join(
          output,
          `${name}-${language}-${size.width}x${size.height}.png`,
        ),
      })
    }
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log(
    'PASS',
    name,
    '15 MUI accordions, chips, reusable ratings, filtering, native selection and reachable controls across seven phone/tablet sizes in FR/EN',
  )
})
