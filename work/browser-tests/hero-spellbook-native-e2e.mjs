import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  closePanel,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'
import { openHeroSheet, selectHeroSection } from './native-hero-sheet.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const language = process.env.UI_LANGUAGE || 'en'
const scenario = '000 - Spellbook verification'
const fixture = execFileSync('python3', [
  '-c',
  `
import io, json, sys, zipfile
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as result:
    for name in source.namelist():
        data = source.read(name)
        if name == 'header.json':
            header = json.loads(data)
            header['name'] = sys.argv[1]
            data = json.dumps(header).encode()
        if name == 'objects.json':
            objects = json.loads(data)
            for hero in objects:
                if hero.get('instanceName') == 'goonkHero':
                    hero['options']['artifacts'] = {'rightHand': 'core:centaurAxe', 'spellbook': 'core:spellBook'}
                    hero['options']['spellBook'] = ['core:magicArrow', 'core:viewEarth']
            data = json.dumps(objects).encode()
        result.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())
`,
  scenario,
])
const words = {
  en: {
    mana: 'Mana',
    hero: 'Goonk Guardian',
    slot: /^Spellbook: Spell Book$/,
    book: 'Spellbook',
    kinds: 'Spell types',
    adventure: 'Adventure spells',
    combat: 'Combat spells',
  },
  fr: {
    mana: 'Magie',
    hero: 'Gardien des Goonks',
    slot: /^Livre de sorts: Livre des Sorts$/,
    book: 'Livre de sorts',
    kinds: 'Types de sorts',
    adventure: 'Sorts d’aventure',
    combat: 'Sorts de combat',
  },
}[language]

async function followNativeCopies(page) {
  const copies = { draws: [], openings: 0 }
  await page.exposeFunction('reportNativeCopy', (target) =>
    copies.draws.push(target),
  )
  await page.exposeFunction('reportBookOpening', () => {
    copies.openings += 1
  })
  await page.addInitScript(() => {
    let opening = false
    let displayed = null
    addEventListener(
      'click',
      (event) => {
        const slot = event.target.closest?.('[data-hero-slot="17"]')
        if (opening || !slot || displayed !== 'hero') return
        opening = true
        reportBookOpening()
      },
      { capture: true },
    )
    addEventListener(
      'goonk-state',
      ({ detail }) => {
        displayed = detail.mode
        if (displayed !== 'hero') opening = false
      },
      { capture: true },
    )
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      const { canvas } = this
      const shown =
        canvas.id === 'mobile-scene' || canvas.classList.contains('hero-face')
      if (opening && source?.id === 'canvas' && shown)
        reportNativeCopy(canvas.id || canvas.className)
      return drawImage.call(this, source, ...args)
    }
  })
  return copies
}

async function verifyMapMana(journey) {
  const { page, engine } = journey
  const { heroMana, heroManaLimit, heroes } = engine.current()
  assert(Number.isFinite(heroMana) && Number.isFinite(heroManaLimit))
  assert(
    heroes.every(
      (hero) => Number.isFinite(hero.mana) && Number.isFinite(hero.manaLimit),
    ),
  )
  const amount = `${words.mana} ${heroMana}/${heroManaLimit}`
  await page
    .getByRole('button', { name: words.hero, pressed: true })
    .getByText(amount, { exact: true })
    .waitFor()
  const { heroWindow } = await openHeroSheet(journey, language)
  assert.deepEqual(
    { mana: heroWindow.mana, limit: heroWindow.manaLimit },
    { mana: heroMana, limit: heroManaLimit },
  )
}

async function openBook(journey, copies) {
  const { page, engine } = journey
  const { openings } = copies
  await page.getByRole('button', { name: words.slot }).tap()
  const { spellbook } = await engine.untilMode('spellbook')
  assert.equal(spellbook.inCombat, false)
  await page.getByRole('dialog', { name: words.book }).waitFor()
  await page.getByRole('tablist', { name: words.kinds }).waitFor()
  assert(copies.openings > openings, 'The book opening is observed')
  assert.deepEqual(
    copies.draws,
    [],
    'No native desktop book is copied during the transition',
  )
}

async function closeBook(journey) {
  const { page } = journey
  await closePanel(journey, 'hero')
  await page
    .getByRole('dialog', { name: words.book })
    .waitFor({ state: 'detached' })
  await page.getByRole('button', { name: words.slot }).waitFor()
}

async function browseSpells({ page, engine }) {
  const { mana } = engine.current().spellbook
  for (const [name, combat] of [
    [words.combat, true],
    [words.adventure, false],
  ]) {
    await page.getByRole('tab', { name }).tap()
    const { spellbook } = await engine.until(
      ({ spellbook: book }) =>
        book?.combatSpells === combat && book.spells?.length > 0,
      `The engine lists: ${name}`,
    )
    assert.equal(spellbook.mana, mana)
    await page.getByRole('tab', { name, selected: true }).waitFor()
  }
}

let copies
const journey = await openNativeJourney({
  browserName,
  language,
  viewport: { width: 390, height: 844 },
  scenario: fixture,
  prepare: async (page) => {
    copies = await followNativeCopies(page)
  },
})
try {
  await startScenario(journey, scenario)
  await verifyMapMana(journey)
  await selectHeroSection(journey, language, 'equipment')
  await openBook(journey, copies)
  await closeBook(journey)
  await journey.page.setViewportSize({ width: 844, height: 390 })
  await openBook(journey, copies)
  await browseSpells(journey)
  await closeBook(journey)
  await closePanel(journey, 'map')
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS native spellbook equipment, portrait, landscape, categories, mana and return to map (${browserName}, ${language})`,
  )
} finally {
  await journey.close()
}
