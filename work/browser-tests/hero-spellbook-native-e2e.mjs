import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { silenceTestAudio } from './silent-audio.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium, webkit } = requireQualityPackage('playwright')
const browserName = process.env.TEST_BROWSER || 'chromium'
const engines = { chromium, webkit }
const engine = engines[browserName]
assert(engine, `Unsupported browser: ${browserName}`)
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

const viewport = { width: 390, height: 844 }
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8783'
const browser = await engine.launch({
  executablePath:
    browserName === 'chromium' ? process.env.CHROME_PATH : undefined,
})
const page = await browser.newPage({ viewport, hasTouch: true })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 120000 })
const command = (...argumentsList) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...argumentsList, ...Array(6 - argumentsList.length).fill(0)],
  )

async function openHero() {
  await silenceTestAudio(page)
  await page.addInitScript((selectedLanguage) => {
    localStorage.setItem('heroes-goonk.language', selectedLanguage)
    addEventListener('goonk-state', (event) => {
      window.spellbookTestState = event.detail
    })
  }, language)
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  assert.equal(await page.locator('html').getAttribute('lang'), language)
  await page.evaluate(
    (bytes) =>
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',
        Uint8Array.from(bytes),
      ),
    [...fixture],
  )
  await command(20, 1)
  await wait(
    (name) =>
      goonkMobileState.lobbyReady &&
      goonkMobileState.maps?.some((map) => map.name === name),
    scenario,
  )
  const index = await page.evaluate(
    (name) => goonkMobileState.maps.find((map) => map.name === name).index,
    scenario,
  )
  await page
    .locator('[data-setting=mobile-map-select] .lobby-choice-card')
    .tap()
  await page.locator(`.lobby-picker [data-choice-value="${index}"]`).tap()
  await wait(
    (name) => window.spellbookTestState?.selectedMap === name,
    scenario,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  const mapMana = await page.evaluate(() => ({
    mana: goonkMobileState.heroMana,
    limit: goonkMobileState.heroManaLimit,
    heroes: goonkMobileState.heroes,
  }))
  assert(Number.isFinite(mapMana.mana) && Number.isFinite(mapMana.limit))
  assert(
    mapMana.heroes.every(
      (hero) => Number.isFinite(hero.mana) && Number.isFinite(hero.manaLimit),
    ),
  )
  assert.equal(
    await page
      .locator('.hero-movement-item.is-active .hero-mana')
      .textContent(),
    `${language === 'fr' ? 'Magie' : 'Mana'} ${mapMana.mana}/${mapMana.limit}`,
  )
  await command(55)
  await wait(
    () =>
      goonkMobileState.mode === 'hero' &&
      goonkMobileState.heroWindow?.slots.length === 19,
  )
  const heroMana = await page.evaluate(() => ({
    mana: goonkMobileState.heroWindow.mana,
    limit: goonkMobileState.heroWindow.manaLimit,
  }))
  assert.deepEqual(heroMana, { mana: mapMana.mana, limit: mapMana.limit })
}

async function observeTransition() {
  await page.evaluate(() => {
    window.spellbookTestTransition = { armed: false, started: false, draws: [] }
    const transition = window.spellbookTestTransition
    const nativeCommand = Module._vcmiMobileCommand
    Module._vcmiMobileCommand = (...args) => {
      if (transition.armed && args[0] === 62 && args[1] === 17) {
        transition.started = true
        transition.armed = false
      }
      return nativeCommand(...args)
    }
    const drawImage = CanvasRenderingContext2D.prototype.drawImage
    CanvasRenderingContext2D.prototype.drawImage = function (source, ...args) {
      if (
        transition.started &&
        goonkMobileState.mode === 'hero' &&
        source?.id === 'canvas' &&
        (this.canvas.id === 'mobile-scene' ||
          this.canvas.classList.contains('hero-face'))
      ) {
        transition.draws.push(this.canvas.id || this.canvas.className)
      }
      return drawImage.call(this, source, ...args)
    }
  })
}

async function openBook() {
  await page.evaluate(() =>
    Object.assign(window.spellbookTestTransition, {
      armed: true,
      started: false,
      draws: [],
    }),
  )
  await page.locator('[data-hero-slot="17"]').tap()
  await wait(() => goonkMobileState.mode === 'spellbook')
  const transition = await page.evaluate(() => ({
    ...window.spellbookTestTransition,
  }))
  assert(transition.started)
  assert.deepEqual(
    transition.draws,
    [],
    'No native desktop book is copied during the transition',
  )
  assert.equal(
    await page.evaluate(() => goonkMobileState.spellbook.inCombat),
    false,
  )
  assert(await page.locator('.spell-contexts').isVisible())
}

async function closeBook() {
  await page
    .locator('[data-close-book]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.mode === 'hero')
  await page.locator('.mobile-spellbook').waitFor({ state: 'detached' })
  assert(await page.locator('.hero-equipment-page').isVisible())
}

try {
  await openHero()
  await observeTransition()
  await openBook()
  await closeBook()
  await page.setViewportSize({ width: 844, height: 390 })
  await openBook()
  const mana = await page.evaluate(() => goonkMobileState.spellbook.mana)
  for (const combat of [true, false]) {
    await page.locator(`[data-spell-context="${Number(combat)}"]`).tap()
    await wait(
      (combat) =>
        goonkMobileState.spellbook.combatSpells === combat &&
        goonkMobileState.spellbook.spells?.length,
      combat,
    )
    assert.equal(
      await page.evaluate(() => goonkMobileState.spellbook.mana),
      mana,
    )
  }
  await closeBook()
  await page
    .locator('[data-hero-close]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.deepEqual(errors, [])
  console.log(
    `PASS native spellbook equipment, portrait, landscape, categories, mana and return to map (${browserName}, ${language})`,
  )
} finally {
  await browser.close()
}
