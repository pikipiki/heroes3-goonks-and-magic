import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  cases,
  caseState,
  exits,
  landscape,
  portrait,
  railScreen,
  square,
  towns,
  wording,
} from './bounded-concealment-cases.mjs'
import { openShell, readEntries } from './shell-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

async function expectOutOfReach(control, place) {
  await expect(control, place).toHaveCount(1)
  await expect(control, place).toBeHidden()
  await control.focus()
  await expect(control, place).not.toBeFocused()
}
const expectCommands = (page, expected, place) =>
  expect
    .poll(() => readEntries(page, 'Sent commands'), { message: place })
    .toEqual(expected.map((command) => [...command, 0, 0, 0, 0, 0].slice(0, 6)))

async function expectRailExits({ page, show, app, words }) {
  const every = app.getByRole('button', {
    name: words.close,
    exact: true,
    includeHidden: true,
  })
  const offered = app.getByRole('button', { name: words.close, exact: true })
  for (const [screen, command] of Object.entries(exits)) {
    await page.setViewportSize(portrait)
    await show(caseState(screen))
    await expect(every, screen).toHaveCount(1)
    await offered.tap()
    await expectCommands(page, [[command]], `${screen} source`)
    await show(caseState('map'))
    await expect(every, `${screen} left`).toHaveCount(0)

    await page.setViewportSize(landscape)
    await show(caseState(screen))
    await expect(every, screen).toHaveCount(2)
    await expectOutOfReach(every.filter({ visible: false }), screen)
    await expect(offered, screen).toHaveCount(1)
    await offered.tap()
    await expectCommands(page, [[command]], `${screen} rail`)
    await page.setViewportSize(portrait)
    await expect(every, `${screen} turned`).toHaveCount(1)
    await offered.focus()
    await expect(offered, `${screen} turned`).toBeFocused()
    await page.setViewportSize(landscape)
    await show(caseState('map'))
    await expect(every, `${screen} closed`).toHaveCount(0)
  }
}

async function expectHeroSections({ page, show, app, words }) {
  const state = caseState('hero-army')
  state.heroWindow = { ...state.heroWindow, canRebalanceSourceArtifacts: true }
  const navigation = app.getByRole('navigation', { name: words.sheet })
  const source = (name) =>
    navigation.getByRole('button', { name, exact: true, includeHidden: true })
  const choose = async (name) => {
    await navigation.getByRole('combobox', { name: words.section }).tap()
    await page.getByRole('option', { name, exact: true }).tap()
  }
  for (const viewport of [landscape, portrait]) {
    await page.setViewportSize(viewport)
    await show(state)
    await expect(navigation.getByRole('button')).toHaveCount(1)
    for (const name of [...words.tabs, words.classic])
      await expectOutOfReach(source(name), name)
    for (const name of words.tabs.filter((_tab, index) => index !== 2)) {
      await choose(name)
      await expect(source(name)).toHaveAttribute('aria-pressed', 'true')
    }
    await choose(words.tabs[1])
    await expect(
      app.getByRole('region', { name: words.worn, exact: true }),
    ).toBeVisible()
    await expectCommands(page, [], 'sections stay on the sheet')
    await choose(words.tabs[2])
    await expectCommands(page, [[102, 1]], 'rebalance')
    await choose(words.classic)
    for (const name of [...words.tabs, words.classic])
      await expect(source(name), name).toHaveCount(0)
    await app.getByRole('button', { name: /^(Vue mobile|Mobile view)$/ }).tap()
    await expect(source(words.classic)).toHaveCount(1)
    await show(caseState('map'))
    await expect(source(words.classic)).toHaveCount(0)
  }
}

async function expectSetupChoices({ page, show, app, words }) {
  const setup = caseState('setup')
  const [castle] = setup.factions
  const [scenario] = setup.maps
  const state = {
    ...setup,
    factions: [castle, { id: 1, key: 'core:rampart', name: 'Rampart' }],
    maps: [scenario, { ...scenario, index: 1, name: 'Second scenario' }],
  }
  const native = (name) =>
    app.getByRole('combobox', { name, exact: true, includeHidden: true })
  const [scenarioName, castleName, difficultyName] = words.choices
  await show(state)
  await expect(app.getByRole('combobox')).toHaveCount(0)
  for (const name of [...words.choices, words.players]) {
    await expect(native(name), name).toHaveCount(2)
    await expectOutOfReach(native(name).first(), name)
    await expectOutOfReach(native(name).last(), name)
  }
  await app.getByRole('radio', { name: 'Expert' }).check()
  await expectCommands(page, [[25, 3]], 'difficulty')
  await expect(native(difficultyName).first()).toHaveValue('3')

  await show({ ...state, difficulty: 3 })
  await app.getByRole('button', { name: /^(Faction de|Starting)/ }).tap()
  await page.getByRole('button', { name: /^(Rampart|Rempart)/ }).tap()
  await expectCommands(page, [[37, 1]], 'castle')
  await expect(native(castleName).first()).toHaveValue('1')

  await show({ ...state, difficulty: 3, selectedFaction: 1 })
  await app.getByRole('button', { name: /The King and Queen/ }).tap()
  await page.getByRole('button', { name: /^Second scenario/ }).tap()
  await expectCommands(page, [[24, 1]], 'scenario')

  await app.getByRole('button', { name: words.generator }).tap()
  await app.getByRole('button', { name: words.increase, exact: true }).tap()
  await expect(native(words.players).first()).toHaveValue('3')
  await show(caseState('map'))
  await expect(native(scenarioName)).toHaveCount(0)
}

async function openArmies({ page, app, show, words }) {
  await show(caseState('town-army-visitor'))
  const direct = app.getByRole('button', { name: words.armies, exact: true })
  const more = app.getByRole('button', { name: words.more, exact: true })
  const listed = page.getByRole('menuitem', { name: words.armies, exact: true })
  await expect(direct.or(more).first()).toBeVisible()
  if (!(await direct.isVisible())) await more.tap()
  await direct.or(listed).tap()
}

async function openTowns({ app, show, words }) {
  await show({ ...caseState('map'), towns })
  await app.getByRole('button', { name: words.castles, exact: true }).tap()
}

async function expectSheetExits({ page, show, app, words }) {
  const sheet = app.getByRole('dialog')
  const all = (name) =>
    sheet.getByRole('button', { name, exact: true, includeHidden: true })
  for (const viewport of [landscape, portrait]) {
    await page.setViewportSize(viewport)
    for (const open of [openArmies, openTowns]) {
      await open({ page, app, show, words })
      await expect(all(words.back), words.back).toHaveCount(0)
      await expect(all(words.close), words.close).toHaveCount(1)
      await expect(all(words.close), words.close).toBeVisible()
      await all(words.close).tap()
      await expect(sheet, words.close).toHaveCount(0)
      await expect(all(words.close), words.close).toHaveCount(0)
    }
    await show(caseState('weekly-roster-town'))
    await app.getByRole('button', { name: /(Jour|Day) 1 / }).tap()
    await expect(
      sheet.getByRole('button', { includeHidden: true }),
    ).toHaveCount(1)
    await expect(all(words.back)).toHaveCount(0)
    await all(words.close).tap()
    await expect(sheet).toHaveCount(0)
    await expectCommands(page, [[88, 1], [88]], 'weekly recruits')
  }
}

async function expectWholeGold({ kingdom, app, screen }) {
  const gold = kingdom.getByRole('listitem', {
    name: /^(Gold|Or)\b/,
    includeHidden: true,
  })
  await expect(gold, screen).toBeInViewport({ ratio: 1 })
  await expect(async () => {
    const heading = app.getByRole('dialog').getByRole('heading').first()
    const [bar, title] = [
      await kingdom.boundingBox(),
      await heading.boundingBox(),
    ]
    expect(title.y, screen).toBeGreaterThanOrEqual(bar.y + bar.height)
  }).toPass({ timeout: 5000 })
}

async function expectPurchaseCopy({ page, show, app, words }) {
  const copy = app.getByRole('list', {
    name: words.available,
    includeHidden: true,
  })
  const kingdom = app.getByRole('list', {
    name: words.kingdom,
    includeHidden: true,
  })
  const calendar = app
    .getByRole('dialog')
    .getByText(words.recruits, { exact: true })
  const openings = {
    armies: () => openArmies({ page, app, show, words }),
    'progression-tower': () => show(caseState('progression-tower')),
    'progression-family': () => show(caseState('progression-family')),
    'progression-banners': () => show(caseState('progression-banners')),
  }
  for (const [screen, open] of Object.entries(openings)) {
    await page.setViewportSize(landscape)
    await open()
    await expect(copy, screen).toHaveCount(1)
    await expect(copy, screen).toBeVisible()
    for (const viewport of [portrait, square]) {
      await page.setViewportSize(viewport)
      await expect(copy, screen).toHaveCount(0)
      await expect(calendar, screen).toHaveCount(0)
      if (screen === 'armies') await expect(kingdom, screen).toBeVisible()
      else await expectWholeGold({ kingdom, app, screen })
    }
    await page.setViewportSize(landscape)
    await expect(copy, screen).toHaveCount(1)
    await show(caseState('map'))
    await expect(copy, screen).toHaveCount(0)
  }
}

async function expectCreatureTitles({ page, show, app }) {
  const titles = app.getByRole('heading', { level: 3, includeHidden: true })
  const plain = caseState('creature')
  const veteran = {
    ...plain.creatureUnit,
    experiencePerUnit: 10,
    experienceRank: 1,
  }
  await page.setViewportSize(landscape)
  await show(plain)
  await expect(app.getByRole('heading', { level: 2 })).toHaveCount(1)
  await expect(titles).toHaveCount(0)
  await show(caseState('map'))
  await show({ ...plain, creatureUnit: veteran })
  const tabs = app.getByRole('tab')
  await expect(tabs).not.toHaveCount(0)
  for (const tab of await tabs.all()) {
    await tab.tap()
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    await expect(titles).toHaveCount(0)
  }
}

async function expectSingleExits({ page, show, app, words }) {
  const all = (name) =>
    app.getByRole('button', { name, exact: true, includeHidden: true })
  const covered = all(words.close).filter({ visible: false })
  const offered = all(words.close).filter({ visible: true })
  const unseenReturn = all(words.back).filter({ visible: false })
  for (const viewport of [portrait, landscape]) {
    await page.setViewportSize(viewport)
    for (const [screen] of cases) {
      const place = `${screen} ${viewport.width}x${viewport.height}`
      const replaced = viewport === landscape && railScreen.test(screen)
      await show(caseState(screen))
      await expect(covered, place).toHaveCount(replaced ? 1 : 0)
      if (replaced) await expect(offered, place).toHaveCount(1)
      await expect(unseenReturn, `${place} return`).toHaveCount(0)
    }
  }
}

const checks = {
  rail: expectRailExits,
  hero: expectHeroSections,
  setup: expectSetupChoices,
  sheets: expectSheetExits,
  purchase: expectPurchaseCopy,
  creature: expectCreatureTitles,
  exits: expectSingleExits,
}
const selected = process.env.CASES?.split(',') ?? Object.keys(checks)
let failures = 0

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  if ((process.env.UI_ENGINE ?? engineName) !== engineName) continue
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en'])
      for (const name of selected) {
        const context = `${engineName} ${language}: ${name}`
        const page = await browser.newPage({ hasTouch: true })
        page.setDefaultTimeout(10000)
        await silenceTestAudio(page)
        const show = await openShell(page, cases, language)
        const words = wording[language]
        const app = page.getByRole('region', { name: words.app, exact: true })
        try {
          await checks[name]({ page, show, app, words })
          console.log(`PASS ${context}`)
        } catch (error) {
          failures += 1
          console.error(`FAIL ${context}\n${error.message}`)
        }
        await page.close()
      }
  } finally {
    await browser.close()
  }
}
if (failures) throw new Error(`${failures} bounded concealment checks failed`)
