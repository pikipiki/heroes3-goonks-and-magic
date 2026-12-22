import assert from 'node:assert/strict'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    skills: [
      'Attaque',
      'Défense',
      'Points de vie',
      'Dégâts',
      'Vitesse',
      'Magie',
    ],
    tree: 'Arbre de spécialisation',
    resources: 'Ressources disponibles',
  },
  en: {
    skills: ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic'],
    tree: 'Specialization tree',
    resources: 'Available resources',
  },
}
const measureDialog = `<script>
const rectangle=node=>{if(!node)return null;const {x,y,right,bottom,width,height}=node.getBoundingClientRect();return{x,y,right,bottom,width,height};};
addEventListener("inspect",()=>{const paper=document.querySelector("[role=dialog]"),text=paper.querySelector(".dialog-choice-description"),dock=paper.querySelector(".ui-action-dock");reportPageCall("layout",[{
 scroll:text?.scrollHeight,client:text?.clientHeight,
 description:rectangle(text),
 summary:rectangle(paper.querySelector(".commander-summary")),
 field:rectangle(paper.querySelector(".commander-choice-field")),
 facts:[...paper.querySelectorAll(".commander-facts>div")].map(rectangle),
 header:rectangle(paper.querySelector(".ui-screen-header")),
 dock:rectangle(dock),
 actions:[...paper.querySelectorAll(".ui-action-dock>button")].map(rectangle).filter(({height})=>height>0),
}]);});</script>`

function commanderState(dialogKind, skills, selected = 0) {
  const choosing = dialogKind === 'commander-level-up'
  const choices = skills.map((label, skillId) => ({
    skillId,
    label,
    description: `${label}\n${'Description native complète. '.repeat(45)}`,
    inspectable: !choosing,
    selectable: choosing,
    selected: choosing && skillId === selected,
    rect: { x: 100 + skillId * 40, y: 200, w: 32, h: 32 },
  }))
  return {
    resources: [99999, 99999, 99999, 99999, 99999, 99999, 99999999, 99999],
    mode: 'dialog',
    dialogKind,
    turn: true,
    windowToken: 5,
    rect: { x: 0, y: 0, w: 800, h: 600 },
    dialogPresentation: {
      title: 'Commander',
      unit: {
        name: 'Succube',
        speed: 4,
        attack: 6,
        defense: 6,
        damageMin: 45,
        damageMax: 90,
        health: 40,
      },
      choices,
      commanderTree: {
        masterRank: 4,
        maxRank: 5,
        skills: skills.map((name, id) => ({ id, name, rank: 1 })),
        abilities: [],
      },
    },
  }
}

async function boxesOf(dialog, text, landscape) {
  const facts = await dialog.getByRole('definition').all()
  const box = (locator, message) => visibleBox(locator, message)
  return {
    preview: await box(
      dialog.getByLabel('Succube', { exact: true }).first(),
      'Artwork',
    ),
    title: await box(dialog.getByRole('heading', { level: 2 }), 'Title'),
    description: await box(
      dialog.getByText(/Description native/),
      'Description',
    ),
    select: await box(dialog.getByRole('combobox'), 'Skill selector'),
    resources:
      landscape &&
      (await box(
        dialog.getByRole('list', { name: text.resources }),
        'Resources',
      )),
    facts: await Promise.all(facts.map((fact) => box(fact, 'Statistic'))),
  }
}

async function layoutOf(bridge) {
  await bridge.emit('inspect')
  return bridge.reported('layout').at(-1)[0]
}

async function checkLayout({ dialog, bridge, text, size }) {
  const combo = dialog.getByRole('combobox')
  await combo.waitFor()
  assert.equal(await combo.count(), 1, 'One Select replaces six buttons')
  for (const skill of text.skills)
    assert.equal(
      await dialog.getByRole('button', { name: skill, exact: true }).count(),
      0,
      'Six buttons are replaced by one Select',
    )
  assert.equal(await combo.getByAltText(/^$/).count(), 1)
  const facts = dialog.getByRole('definition')
  assert.equal(await facts.count(), 4, 'Four compact creature statistics')
  assert.equal(await facts.getByAltText(/^$/).count(), 0)
  const boxes = await boxesOf(dialog, text, size.width > size.height)
  const message = JSON.stringify({ size, boxes })
  assert(boxes.preview.width > 64 && boxes.preview.height >= 64, message)
  const layout = await layoutOf(bridge)
  const detail = JSON.stringify({ size, layout })
  assert(
    layout.client > 60 && layout.scroll > layout.client,
    `The long description scrolls ${detail}`,
  )
  assert.equal(layout.facts.length, 4, detail)
  assert(
    layout.facts.every(({ width, height }) => width > 50 && height >= 30),
    `Readable statistics ${detail}`,
  )
  assert(boxes.description.height > 60, message)
  if (size.width < size.height) return
  assert(boxes.title.y >= boxes.resources.bottom, message)
  assert(boxes.resources.x >= boxes.description.right - 1, message)
  assert(boxes.title.bottom <= boxes.select.y + 1, message)
  assert(boxes.preview.right <= boxes.description.x + 1, message)
  assert(boxes.description.right <= boxes.select.x + 1, message)
  const { summary, description, field } = layout
  assert(
    summary.width < field.width && description.width >= summary.width,
    `Narrow art leaves room for the commands ${detail}`,
  )
  assert(
    Math.abs(description.y - summary.y) < 1 &&
      Math.abs(description.bottom - summary.bottom) < 1,
    `The description uses the full content height ${detail}`,
  )
}

async function checkChoice({ page, bridge, dialog, text, kind }) {
  const speed = text.skills[4]
  const before = bridge.reported('pointer').length
  await dialog.getByRole('combobox').click()
  const options = page.getByRole('option')
  await options.first().waitFor()
  assert.equal(await options.getByAltText(/^$/).count(), 6)
  await page.getByRole('option', { name: speed, exact: true }).click()
  const presses = () => bridge.reported('pointer').length - before
  if (kind === 'commander') {
    await dialog
      .getByRole('paragraph')
      .filter({ hasText: new RegExp(`^${speed}`) })
      .waitFor()
    await bridge.settle()
    assert.equal(presses(), 0, 'Inspection never submits a level-up choice')
    return
  }
  await untilAccepted(presses, Boolean, 'One native selection')
  await bridge.settle()
  assert.equal(presses(), 1, 'Exactly one native selection')
  await bridge.state(commanderState(kind, text.skills, 4))
  await dialog.getByRole('combobox').getByText(speed, { exact: true }).waitFor()
}

async function checkTree({ page, bridge, dialog, text, size }) {
  await dialog.getByRole('button', { name: text.tree, exact: true }).click()
  const tree = page.getByRole('dialog')
  await dialog
    .getByRole('combobox', {
      name: /^(Commander skill|Compétence du commandant)$/,
    })
    .waitFor({ state: 'hidden' })
  const resources = await visibleBox(
    tree.getByRole('list', { name: text.resources }),
    'Resources',
  )
  const title = await visibleBox(
    tree.getByRole('heading', { level: 2 }),
    'Tree title',
  )
  assert(title.y >= resources.bottom, 'Title and resources have distinct rows')
  const { header, dock, actions } = await layoutOf(bridge)
  const detail = JSON.stringify({ header, dock, actions })
  assert(dock.y >= header.bottom, `Actions follow the title ${detail}`)
  assert(actions.length > 0, 'The tree keeps its actions')
  assert(
    actions.every(
      ({ height, bottom }) => height >= 48 && bottom <= size.height + 1,
    ),
    `Tree actions stay reachable ${detail}`,
  )
}

await inEachBrowser(async ({ name, browser }) => {
  for (const [language, text] of Object.entries(wording))
    for (const size of sizes)
      for (const kind of ['commander', 'commander-level-up']) {
        const page = await browser.newPage({
          viewport: size,
          hasTouch: true,
          serviceWorkers: 'block',
          storageState: playerLanguage(language),
        })
        const bridge = await openPageBridge(page, {
          markup: measureDialog,
        })
        await bridge.state(commanderState(kind, text.skills))
        const dialog = page.getByRole('dialog')
        const scene = { page, bridge, dialog, text, size, kind }
        await checkLayout(scene)
        await checkChoice(scene)
        if (size.width > size.height) await checkTree(scene)
        assert.deepEqual(bridge.errors, [])
        await page.close()
      }
  console.log(
    'PASS',
    name,
    'one icon Select, shared text-only creature statistics, readable long description, native choice semantics, FR/EN portrait/landscape',
  )
})
