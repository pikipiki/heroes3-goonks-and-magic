import assert from 'node:assert/strict'
import path from 'node:path'
import {
  boxesOverlap,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  eventually,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const mithrilIcon =
  'mod/wake-of-gods/Mods/mithril/content/sprites/mithril/small.png'
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wording = {
  fr: {
    imp: 'Diablotin',
    hound: 'Chien de l’Enfer',
    className: 'Apostat',
    skill: 'Sagesse',
    close: 'Fermer',
    recruits: /Recrues.*7/s,
  },
  en: {
    imp: 'Imp',
    hound: 'Hell hound',
    className: 'Heretic',
    skill: 'Wisdom',
    close: 'Close',
    recruits: /Recruits.*7/s,
  },
}
const kingdom = {
  turn: true,
  heroName: 'Fiona',
  day: 1,
  resources: [120, 115, 120, 110, 110, 110, 20000, 100],
  resourceTypes: [
    ...Array.from({ length: 7 }, (_, id) => ({ id })),
    {
      id: 7,
      key: 'mithril',
      name: 'Mithril',
      scope: 'wake-of-gods.mithril',
      icon: 'mithril/small.png',
    },
  ],
}
const mapState = {
  ...kingdom,
  mode: 'map',
  movement: 1000,
  movementLimit: 2000,
  mana: 10,
  manaLimit: 10,
  heroes: [
    { index: 0, name: 'Fiona', movement: 1000, mana: 10, manaLimit: 10 },
  ],
}

function heroState(text) {
  const imp = { id: 0, name: text.imp, count: 23, attack: 2, defense: 3 }
  const hound = { id: 1, name: text.hound, count: 5, attack: 10, defense: 6 }
  const fight = { damageMin: 1, damageMax: 7, health: 25, speed: 7 }
  return {
    ...kingdom,
    mode: 'hero',
    heroId: 7,
    heroWindow: {
      id: 7,
      owned: true,
      name: 'Fiona',
      className: text.className,
      commanderIcon: 0,
      level: 1,
      mana: 10,
      manaLimit: 10,
      experience: 76,
      primaryIcons: [0, 1, 2, 3],
      manaIcon: 4,
      experienceIcon: 5,
      primarySkills: [2, 2, 1, 1],
      portrait: { x: 0, y: 0, w: 58, h: 64 },
      skills: [
        {
          name: text.skill,
          mastery: 'Basic',
          description: 'A complete skill description.',
        },
      ],
      slots: Array.from({ length: 19 }, (_, slot) => ({ slot })),
      backpack: [],
    },
    armies: [
      {
        id: 7,
        name: 'Fiona',
        slots: [
          { ...imp, ...fight },
          { ...hound, ...fight },
          { ...hound, ...fight, count: 1 },
        ],
      },
    ],
  }
}

async function openHero(browser, language, viewport) {
  const page = await browser.newPage({
    viewport,
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  await page.route('**/mithril.png', (route) =>
    route.fulfill({ path: path.resolve(mithrilIcon) }),
  )
  const text = wording[language]
  const bridge = await openEngineBridge(page, {
    markup: `<script>window.goonkAssetURLs=[{path:"Mods/${mithrilIcon.split('/Mods/').at(-1)}",url:"/mithril.png"}];addEventListener("inspect",()=>{const boxes=[".hero-face",".hero-card-head>div"].map(part=>{const {x,y,right,bottom}=document.querySelector(part).getBoundingClientRect();return{x,y,right,bottom};});reportEngineCall("identity",boxes);});</script>`,
  })
  await bridge.replace(heroState(text))
  const sheet = page.getByRole('dialog', {
    name: /^(Hero equipment|Équipement du héros)$/,
  })
  const navigation = page.getByRole('navigation', {
    name: /^(Hero sheet|Fiche du héros)$/,
  })
  return {
    page,
    bridge,
    text,
    sheet,
    navigation,
    selector: navigation.getByRole('combobox'),
    close: page.getByRole('button', { name: text.close, exact: true }),
  }
}

async function chooseSection({ page, navigation, selector }, index) {
  await selector.tap()
  const option = page.getByRole('option').nth(index)
  const label = (await option.innerText()).trim()
  await option.tap()
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
  assert.equal((await selector.innerText()).trim(), label)
  const shown = await visibleBox(
    selector.getByText(label, { exact: true }),
    'Selected section label',
  )
  const bounds = await visibleBox(selector, 'Section selector')
  const rail = await visibleBox(navigation, 'Hero navigation')
  assert(
    shown.x >= bounds.x - 1 &&
      shown.right <= bounds.right + 1 &&
      bounds.right <= rail.right + 1,
    `Selected section label fits ${JSON.stringify({ label, shown, bounds })}`,
  )
}

async function checkComposition(scene, size) {
  const { bridge, sheet, navigation, selector, close, page } = scene
  await sheet.waitFor()
  assert.equal(await selector.count(), 1, 'Exactly one section selector')
  await chooseSection(scene, 0)
  const identity = await visibleBox(
    sheet.getByRole('heading', { name: 'Fiona' }),
    'Hero name',
  )
  const summary = await visibleBox(
    sheet.getByRole('paragraph').first(),
    'Hero class',
  )
  const primary = await visibleBox(
    sheet.getByLabel(/^(Primary stats|Statistiques principales)$/),
    'Primary statistics',
  )
  const tabs = await visibleBox(navigation, 'Hero navigation')
  const boxes = JSON.stringify({ size, identity, summary, primary, tabs })
  assert(!boxesOverlap(primary, tabs), boxes)
  assert(!boxesOverlap(primary, identity), boxes)
  assert(!boxesOverlap(primary, summary), boxes)
  await bridge.emit('inspect')
  const [face, card] = bridge.recorded('identity').at(-1)
  assert(!boxesOverlap(face, card), JSON.stringify({ size, face, card }))
  if (size.width > size.height) {
    const cross = await visibleBox(close, 'Close is shown')
    const resources = await visibleBox(
      page.getByRole('list', {
        name: /^(Available resources|Ressources disponibles)$/,
      }),
      'Resources are shown',
    )
    assert(cross.width >= 48 && cross.height >= 48, JSON.stringify(cross))
    assert(
      cross.y <= resources.bottom + 1 && cross.x >= resources.x - 1,
      `Close is beside resources ${JSON.stringify({ cross, resources })}`,
    )
  }
  for (const index of [3, 2, 1, 0]) await chooseSection(scene, index)
}

async function checkCommander({ page, bridge }) {
  await page
    .getByRole('button', { name: /^(Open commander|Ouvrir le commandant)$/ })
    .tap()
  await bridge.settle()
  assert.equal(
    bridge.commands(85).length,
    1,
    'Commander invokes its native action exactly once',
  )
}

async function checkRotation({ page, selector, navigation }, size) {
  const short = Math.min(size.width, size.height)
  const long = Math.max(size.width, size.height)
  const portrait = { width: short, height: long }
  const landscape = { width: long, height: short }
  for (const viewport of [portrait, landscape, portrait]) {
    await page.setViewportSize(viewport)
    await eventually(
      () => visibleBox(navigation, 'Hero navigation'),
      (box) =>
        box.x >= -1 &&
        box.y >= 0 &&
        box.right <= viewport.width + 1 &&
        box.bottom <= viewport.height + 1,
      'Navigation remains inside viewport after rotation',
    )
    assert.equal(await selector.count(), 1, 'Rotation keeps one selector')
  }
  await page.setViewportSize(size)
}

async function checkCalendar({ page, bridge, text }, size) {
  await bridge.replace(mapState)
  const calendar = page.getByRole('button', { name: text.recruits })
  const box = await visibleBox(calendar, 'Calendar is shown')
  assert(
    box.x >= 0 &&
      box.y >= 0 &&
      box.right <= size.width + 1 &&
      box.bottom <= size.height + 1,
    `Recruits cue remains visible ${JSON.stringify(box)}`,
  )
  assert.match(await calendar.innerText(), text.recruits)
  await calendar.getByText(/^(Recrues|Recruits)$/).click({ trial: true })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of sizes) {
      const scene = await openHero(browser, language, size)
      await checkComposition(scene, size)
      await checkCommander(scene)
      await checkRotation(scene, size)
      await checkCalendar(scene, size)
      assert.deepEqual(scene.bridge.errors, [])
      await scene.page.close()
    }
  console.log(
    'PASS',
    name,
    'hero selector and summary, shared close/resource row, rotation and map calendar',
  )
})
