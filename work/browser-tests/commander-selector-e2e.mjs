import assert from 'node:assert/strict'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const words = {
  fr: {
    skills: ['Attaque', 'Défense', 'Vie', 'Dégâts', 'Vitesse', 'Magie'],
    tree: /^Arbre/,
    close: 'Fermer',
    resources: 'Ressources disponibles',
  },
  en: {
    skills: ['Attack', 'Defense', 'Health', 'Damage', 'Speed', 'Magic'],
    tree: 'Specialization tree',
    close: 'Close',
    resources: 'Available resources',
  },
}
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const speed = 4

function commander(dialogKind, labels, chosen = 0) {
  const levelUp = dialogKind === 'commander-level-up'
  const choices = labels.map((label, index) => ({
    skillId: index,
    label,
    description: `${label}\n${'Description native complète. '.repeat(45)}`,
    inspectable: !levelUp,
    selectable: levelUp,
    selected: levelUp && index === chosen,
    rect: { x: 100 + index * 40, y: 200, w: 32, h: 32 },
  }))
  return {
    mode: 'dialog',
    dialogKind,
    turn: true,
    windowToken: 5,
    rect: { x: 0, y: 0, w: 800, h: 600 },
    resources: [99999, 99999, 99999, 99999, 99999, 99999, 99999999, 99999],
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
        skills: labels.map((name, index) => ({ id: index, name, rank: 1 })),
        abilities: [],
      },
    },
  }
}

function createParts(page, text) {
  const dialog = page.getByRole('dialog')
  return {
    dialog,
    title: dialog.getByRole('heading', { level: 2 }),
    preview: dialog.getByLabel('Succube', { exact: true }),
    unit: dialog.getByRole('heading', { level: 3 }),
    terms: dialog.getByRole('term'),
    values: dialog.getByRole('definition'),
    description: dialog.getByText(/Description native/),
    combo: dialog.getByRole('combobox'),
    tree: dialog.getByRole('button', { name: text.tree }),
    menu: dialog.getByRole('button', { name: 'Menu', exact: true }),
    resources: dialog.getByRole('list', { name: text.resources }),
  }
}

const icons = (locator) => locator.getByAltText('', { exact: true })
const edges = async (locator) => {
  const box = await locator.boundingBox()
  return { ...box, right: box.x + box.width, bottom: box.y + box.height }
}

async function checkContent(
  { dialog, combo, terms, values, preview, description },
  text,
  detail,
) {
  await combo.waitFor()
  for (const name of text.skills)
    assert.equal(
      await dialog.getByRole('button', { name }).count(),
      0,
      'Six buttons are replaced by one MUI Select',
    )
  assert.equal(await combo.count(), 1)
  assert.equal(await icons(combo).count(), 1)
  assert.equal(await terms.count(), 4, 'Four compact readable creature labels')
  assert.equal(
    await icons(terms).count(),
    0,
    'Shared creature attributes have no icons',
  )
  assert.equal(
    await icons(values).count(),
    0,
    'Shared creature values have no icons',
  )
  const art = await edges(preview)
  assert(
    art.width > 64 && art.height >= 64,
    'Readable animation ' + detail + JSON.stringify(art),
  )
  let previous = null
  for (const [index, term] of (await terms.all()).entries()) {
    const label = await edges(term)
    const value = await edges(values.nth(index))
    assert(value.bottom - label.y >= 24, 'Readable attribute height ' + detail)
    if (previous?.y === label.y)
      assert(label.x - previous.x > 50, 'Readable attribute width ' + detail)
    else if (previous)
      assert(label.y - previous.y >= 30, 'Readable attribute row ' + detail)
    previous = label
  }
  assert(
    (await edges(description)).height > 60,
    'The description keeps a readable region ' + detail,
  )
}

async function checkScroll(page, description, detail) {
  const before = await description.screenshot()
  await description.hover()
  await page.mouse.wheel(0, 200)
  await eventually(
    () => description.screenshot(),
    (after) => !after.equals(before),
    'Long native description scrolls inside its bounded region ' + detail,
  )
  await page.mouse.wheel(0, -400)
}

async function railBottom({ menu, resources }) {
  const boxes = await Promise.all([menu, resources].map(edges))
  return {
    x: Math.min(...boxes.map((box) => box.x)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  }
}

async function checkColumns(parts, detail) {
  const names = ['title', 'preview', 'unit', 'description', 'combo']
  const boxes = Object.fromEntries(
    await Promise.all(
      names.map(async (name) => [name, await edges(parts[name])]),
    ),
  )
  const { title, preview, unit, description, combo } = boxes
  const chrome = await railBottom(parts)
  const facts = await edges(parts.values.last())
  const message = (reason) =>
    `${reason} ${detail}${JSON.stringify({ ...boxes, chrome, facts })}`
  assert(
    title.y >= chrome.bottom,
    message('Commander title follows the resource bar'),
  )
  assert(
    chrome.x >= description.right - 1,
    message('Resource bar shares the command rail width'),
  )
  assert(
    title.bottom <= combo.y + 1,
    message('Title does not overlap the selector'),
  )
  assert(
    preview.right <= description.x + 1 && description.right <= combo.x + 1,
    message('Artwork, description and compact controls have separate columns'),
  )
  assert(
    preview.width < combo.width && description.width >= preview.width,
    message(
      'Narrow art gives the command rail more width without crowding the description',
    ),
  )
  assert(
    Math.abs(description.y - unit.y) < 1 &&
      Math.abs(description.bottom - facts.bottom) < 1,
    message('Description uses the full content height'),
  )
}

async function chooseSpeed({ page, bridge, parts, text, kind }) {
  const { combo, description } = parts
  const label = text.skills[speed]
  await bridge.clear()
  await combo.click()
  assert.equal(await icons(page.getByRole('option')).count(), 6)
  await page.getByRole('option', { name: label, exact: true }).click()
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
  if (kind === 'commander') {
    await description.filter({ hasText: new RegExp('^' + label) }).waitFor()
    await bridge.settle()
    assert.deepEqual(
      bridge.pointers(),
      [],
      'Inspection never submits a level-up choice',
    )
  } else {
    await bridge.settle()
    assert.equal(bridge.pointers().length, 1, 'Exactly one native selection')
    await bridge.replace(commander(kind, text.skills, speed))
  }
  await combo.filter({ hasText: label }).waitFor()
}

async function checkTree({ page, parts, text }, size, detail) {
  const { dialog, title, tree } = parts
  await tree.click()
  await dialog.getByRole('region').first().waitFor()
  const chrome = await railBottom(parts)
  const heading = await edges(title)
  assert(
    heading.y >= chrome.bottom,
    'Specialization title and resources have distinct rows ' + detail,
  )
  const actions = []
  for (const button of await dialog.getByRole('button').all()) {
    const box = await edges(button)
    if (box.x >= heading.x - 16 && box.y >= heading.bottom) actions.push(box)
  }
  assert(actions.length > 0, 'The tree keeps its actions ' + detail)
  for (const box of actions)
    assert(
      box.height >= 48 && box.bottom <= size.height + 1,
      'Tree actions stay fully reachable below the shared resource bar ' +
        detail +
        JSON.stringify(box),
    )
  await page.screenshot({ path: `/tmp/commander-tree-rail-${size.width}.png` })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of sizes)
      for (const kind of ['commander', 'commander-level-up']) {
        const context = await browser.newContext({
          viewport: size,
          hasTouch: true,
          storageState: savedLanguage(language),
        })
        const page = await context.newPage()
        const bridge = await openEngineBridge(page)
        const text = words[language]
        const parts = createParts(page, text)
        const detail = JSON.stringify({ name, language, kind, size })
        await bridge.replace(commander(kind, text.skills))
        await checkContent(parts, text, detail)
        await checkScroll(page, parts.description, detail)
        if (size.width > size.height) await checkColumns(parts, detail)
        await chooseSpeed({ page, bridge, parts, text, kind })
        if (language === 'fr' && kind === 'commander')
          await page.screenshot({
            path: `/tmp/commander-selector-${name}-${size.width}.png`,
          })
        if (size.width > size.height)
          await checkTree({ page, parts, text }, size, detail)
        assert.deepEqual(bridge.errors, [])
        await context.close()
      }
  console.log(
    'PASS',
    name,
    'one icon Select, shared text-only creature statistics, readable animation and long description, native choice semantics, FR/EN portrait/landscape',
  )
})
