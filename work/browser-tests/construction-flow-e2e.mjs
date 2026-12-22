import assert from 'node:assert/strict'
import { factions } from './construction-catalogue.mjs'
import { openConstruction, projectOf } from './construction-menu-fixture.mjs'
import {
  boxesOverlap,
  inEachBrowser,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 430, height: 932 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
async function checkRoute(
  { page, bridge, steps, layout, openProject, sheet },
  size,
  language,
) {
  await page.setViewportSize(size)
  const project = projectOf('fortress', language)
  const before = bridge.commands().length
  await openProject(project)
  await steps.last().waitFor()
  assert.equal(await steps.count(), 26, 'All 26 real dependency steps retained')
  assert.equal(project.target26.steps.length, 26)
  const portrait = size.height > size.width
  const settled = await untilAccepted(
    layout,
    ({ scrollers }) => !portrait || scrollers.join() === 'sheet-body',
    'Only one portrait content scroller',
  )
  assert.equal(settled.surface, 'plain')
  assert.equal(settled.background, 'none')
  assert.equal(settled.outer, false)
  if (!portrait) checkParts(settled, size)
  await steps.first().click()
  assert.equal(await steps.first().getAttribute('aria-selected'), 'true')
  const actions = sheet.getByRole('contentinfo').getByRole('button')
  assert.equal(await actions.count(), 2, 'One build action beside the return')
  await bridge.settle()
  assert.equal(bridge.commands().length, before, 'Inspection spends nothing')
}

function checkParts({ parts, sheet }, size) {
  const message = JSON.stringify({ size, parts, sheet })
  for (const [index, part] of parts.entries()) {
    assert(
      parts.slice(index + 1).every((other) => !boxesOverlap(part, other)),
      message,
    )
    assert(
      part.x >= sheet.x - 1 &&
        part.y >= sheet.y - 1 &&
        part.right <= sheet.right + 1 &&
        part.bottom <= sheet.bottom + 1,
      message,
    )
  }
}

async function checkFactions({ page, sheet, openProject }) {
  for (const faction of factions)
    for (const size of [sizes[1], sizes[4]]) {
      await page.setViewportSize(size)
      const project = projectOf(faction, 'fr')
      await openProject(project)
      const title = sheet
        .getByRole('article')
        .getByRole('heading', { level: 3 })
      assert((await title.innerText()).trim())
    }
}

function listOf(sheet) {
  const status = sheet.getByRole('tablist', { name: 'État des bâtiments' })
  return {
    status,
    unbuilt: status.getByRole('tab', { name: /^À construire/ }),
    built: status.getByRole('tab', { name: /^Construits/ }),
    category: sheet.getByRole('combobox', { name: 'Catégorie de bâtiment' }),
    panel: sheet.getByRole('tabpanel'),
    locked: sheet.getByRole('button', { name: /^À débloquer/ }),
  }
}

async function chooseCategory(page, category, name) {
  await category.click()
  await page.getByRole('option', { name, exact: true }).click()
  await category.getByText(name, { exact: true }).waitFor()
}

async function checkListLayout({ page, layout }, { status }) {
  for (const size of sizes) {
    const landscape = size.width > size.height
    const wide = landscape && size.width >= 640
    await page.setViewportSize(size)
    if (landscape)
      await untilAccepted(
        () => status.getAttribute('aria-orientation'),
        (value) => value === 'vertical',
        'Vertical tabs in landscape',
      )
    const columns = size.width < 360 ? 2 : wide ? 4 : 3
    const settled = await untilAccepted(
      layout,
      (current) =>
        current.scrollers.length === 1 && current.columns === columns,
      `One list scroller and ${columns} columns at ${size.width}`,
    )
    assert(settled.summaries.every((count) => count >= 3 && count <= 4))
    assert(settled.spare <= 1, JSON.stringify(settled))
    const tabs = await visibleBox(status, 'Status tabs')
    const margin = landscape ? -3.5 : 0.5
    assert(
      tabs.right <= settled.controls.right + margin,
      `Tabs fit inside their controls ${JSON.stringify({ size, tabs })}`,
    )
  }
}

async function checkFilters(
  { page, sheet },
  { status, built, unbuilt, category, panel },
) {
  const references = async () => [
    await status.ariaSnapshot({ mode: 'ai' }),
    (await category.ariaSnapshot({ mode: 'ai' })).match(/ref=\w+/)[0],
  ]
  const controls = sheet.getByRole('navigation')
  const [tabsBefore, comboBefore] = await references()
  const boxBefore = await visibleBox(controls, 'Building filters')
  await chooseCategory(page, category, 'Magie')
  assert.equal((await references())[1], comboBefore, 'Filter stays mounted')
  await built.click()
  assert.equal((await category.innerText()).trim(), 'Magie')
  assert.equal((await references())[1], comboBefore, 'Filter stays mounted')
  const boxAfter = await visibleBox(controls, 'Building filters')
  for (const key of ['x', 'y', 'width', 'height'])
    assert(Math.abs(boxAfter[key] - boxBefore[key]) < 1, `${key} is stable`)
  assert(await panel.isVisible())
  await unbuilt.click()
  await chooseCategory(page, category, 'Toutes')
  const identities = (tree) => tree.match(/ref=\w+/g).slice(0, 3)
  assert.deepEqual(
    identities((await references())[0]),
    identities(tabsBefore),
    'Status tabs stay mounted',
  )
}

async function checkList(scene) {
  const { page, bridge, sheet, goal, steps, back } = scene
  const { state } = projectOf(factions.at(-1), 'fr')
  const town = { ...state, mode: 'town' }
  await bridge.emit('open', { state: town })
  const list = listOf(sheet)
  await list.status.waitFor()
  assert.equal(await list.status.getByRole('tab').count(), 2)
  await list.built.click()
  await list.unbuilt.click()
  await bridge.emit('model', {
    ...town,
    buildings: town.buildings.map((building) =>
      building.id === 7 ? { ...building, allowed: true, state: 7 } : building,
    ),
  })
  await list.locked.waitFor()
  assert.equal(await list.locked.count(), 1, 'One locked group')
  await list.locked.click()
  await checkListLayout(scene, list)
  await checkFilters(scene, list)
  if ((await list.locked.getAttribute('aria-expanded')) !== 'true')
    await list.locked.click()
  await sheet.getByRole('button', { name: /Creuset solaire/ }).click()
  await goal.waitFor()
  if ((await goal.getAttribute('aria-expanded')) !== 'true') await goal.click()
  await steps.last().waitFor()
  const goalStep = sheet.getByRole('tab', { selected: true })
  const goalName = await goalStep.innerText()
  await steps.first().click()
  assert.notEqual(await goalStep.innerText(), goalName)
  await back.click()
  await untilAccepted(
    () => goalStep.innerText(),
    (current) => current === goalName,
    'Back returns to the goal',
  )
  await back.click()
  await list.status.waitFor()
}

async function checkBuild({ bridge, sheet, steps, back, openProject }) {
  const project = projectOf('fortress', 'fr')
  await openProject(project)
  const label = await steps.first().innerText()
  const name = label.split('\n').at(-1).trim()
  await steps.first().click()
  const { buildings } = project.state
  const first = buildings.find((building) => building.name === name)
  assert(first, name)
  const change = (patch) => ({
    ...project.state,
    buildings: buildings.map((building) => ({
      ...building,
      ...(building.id === first.id ? patch : {}),
      missingPrerequisites: building.missingPrerequisites.filter(
        (id) => !patch.built || id !== first.id,
      ),
    })),
  })
  await bridge.emit('model', change({ allowed: true, state: 7 }))
  const action = sheet.getByRole('contentinfo').getByRole('button').first()
  const before = bridge.commands().length
  await action.click()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands().slice(before),
    [[8, first.id]],
    'One build command, no duplicate event bridge',
  )
  assert(await action.isDisabled())
  await bridge.emit('model', change({ built: true, allowed: false }))
  await sheet.getByRole('button', { name: /^Aller à / }).waitFor()
  await back.click()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands().at(-1),
    ['close'],
    'Back returns to recruitment from an unlock route',
  )
}

await inEachBrowser(async ({ name, browser }) => {
  for (const language of ['en', 'fr']) {
    const scene = await openConstruction(browser, language)
    for (const size of sizes) await checkRoute(scene, size, language)
    if (language === 'fr') {
      await checkFactions(scene)
      await checkList(scene)
      await checkBuild(scene)
    }
    assert.deepEqual(scene.bridge.errors, [])
    await scene.page.close()
  }
  console.log(
    'PASS',
    name,
    '26-step real construction chain, ten factions, FR/EN, single portrait scroll, landscape bounds, MUI navigation and command acknowledgement',
  )
})
