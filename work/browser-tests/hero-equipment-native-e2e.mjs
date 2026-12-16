import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const fixture = execFileSync('python3', [
  '-c',
  `import io, json, sys, zipfile
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
 for name in source.namelist():
  data = source.read(name)
  if name == 'header.json':
   header = json.loads(data)
   header['name'] = 'Hero equipment fixture'
   data = json.dumps(header).encode()
  if name == 'objects.json':
   objects = json.loads(data)
   hero = next(obj for obj in objects if obj.get('instanceName') == 'goonkHero')
   hero['options']['artifacts'] = {'rightHand': 'core:centaurAxe', 'spellbook': 'core:spellBook'}
   data = json.dumps(objects).encode()
  target.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())`,
])

const browser =
  process.env.BROWSER === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--no-sandbox'],
      })
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8783'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const capturePrefix = `/private/tmp/hero-equipment-native${language === 'fr' ? '-fr' : ''}`
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const page = await browser.newPage({ viewport: portrait, hasTouch: true })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.setDefaultTimeout(15000)

const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 120000 })
const attack = () =>
  page.evaluate(() => goonkMobileState.heroWindow.primarySkills[0])
const slot = (number) => page.locator(`[data-hero-slot="${number}"]`)

async function selectHeroSection(section) {
  const button = page.locator(
    section === 'classic'
      ? '[data-hero-classic]'
      : `[data-hero-tab="${section}"]`,
  )
  if (await button.isVisible()) {
    await button.tap()
    return
  }
  const sectionSelect = page.locator('.hero-bag-tabs .MuiSelect-select')
  if (await sectionSelect.isVisible()) {
    await sectionSelect.tap()
    await page.locator(`.MuiMenuItem-root[data-value="${section}"]`).tap()
    return
  }
  await page.locator('.mobile-top>[data-ui-hero-tabs]').tap()
  await page.locator(`[data-ui-hero-tab="${section}"]`).tap()
}

try {
  await page.addInitScript(
    ({ encodedMap, language }) => {
      localStorage.setItem('heroes-goonk.language', language)
      let configuredModule
      Object.defineProperty(window, 'Module', {
        configurable: true,
        get: () => configuredModule,
        set: (module) => {
          configuredModule = module
          let callMain
          Object.defineProperty(module, 'callMain', {
            configurable: true,
            set: (run) => {
              callMain = run
            },
            get: () =>
              function (...args) {
                module.FS.writeFile(
                  '/home/web_user/.local/share/vcmi/Maps/HeroEquipmentFixture.vmap',
                  Uint8Array.from(atob(encodedMap), (character) =>
                    character.charCodeAt(0),
                  ),
                )
                return callMain.apply(module, args)
              },
          })
        },
      })
    },
    { encodedMap: fixture.toString('base64'), language },
  )
  await silenceTestAudio(page)
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  await page.evaluate(() => Module._vcmiMobileCommand(20, 1, 0, 0, 0, 0))
  await wait(
    () =>
      !goonkMobileState.mapsLoading &&
      goonkMobileState.maps?.some(
        (map) => map.name === 'Hero equipment fixture',
      ),
  )
  const mapIndex = await page.evaluate(
    () =>
      goonkMobileState.maps.find((map) => map.name === 'Hero equipment fixture')
        .index,
  )
  await page
    .locator('[data-setting=mobile-map-select] .lobby-choice-card')
    .tap()
  await page.locator(`.lobby-picker [data-choice-value="${mapIndex}"]`).tap()
  await wait(
    () =>
      goonkMobileState.selectedMap === 'Hero equipment fixture' &&
      goonkMobileState.lobbyReady,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  await page.locator('[data-ui=heroes]').tap()
  await wait(
    () =>
      goonkMobileState.mode === 'hero' &&
      goonkMobileState.heroWindow?.slots.length === 19,
  )
  if (
    (await page
      .locator('.hero-equipment-page')
      .getAttribute('data-inventory')) !== 'worn'
  ) {
    await selectHeroSection('worn')
  }

  const startingAttack = await attack()
  const weapon = await page.evaluate(() =>
    goonkMobileState.heroWindow.slots.find((item) => item.slot === 3),
  )
  assert(weapon?.name)
  await slot(3).tap()
  await page.locator('[data-hero-move]').tap()
  await wait(() => Boolean(goonkMobileState.heroWindow?.picked))
  await selectHeroSection('backpack')
  const emptySlot = await page.evaluate(
    () =>
      goonkMobileState.heroWindow.backpack.find(
        (item) => !item.name && item.allowed,
      ).slot,
  )
  await slot(emptySlot).tap()
  await page.locator('[data-hero-confirm-move]').tap()
  await wait(
    (index) =>
      !goonkMobileState.heroWindow?.picked &&
      goonkMobileState.heroWindow?.backpack.some(
        (item) => item.slot === index && item.name,
      ),
    emptySlot,
  )
  assert.equal(await attack(), startingAttack - 2)

  await slot(emptySlot).tap()
  await page.locator('[data-hero-move]').tap()
  await wait(() => Boolean(goonkMobileState.heroWindow?.picked))
  await selectHeroSection('worn')
  const confirmation = page.locator('[data-hero-confirm-move]')
  assert(await confirmation.isDisabled())
  await slot(3).tap()
  assert(await confirmation.isEnabled())
  assert(
    await page.evaluate(() => Boolean(goonkMobileState.heroWindow?.picked)),
  )
  for (const [label, viewport] of [
    ['landscape', landscape],
    ['portrait', portrait],
  ]) {
    await page.setViewportSize(viewport)
    await wait(({ width, height }) => {
      const app = document.querySelector('#mobile-app')
      const button = document.querySelector('[data-hero-confirm-move]')
      const rect = button?.getBoundingClientRect()
      return (
        rect &&
        Math.abs(app.clientWidth - width) < 2 &&
        Math.abs(app.clientHeight - height) < 2 &&
        rect.bottom <= height + 1
      )
    }, viewport)
    const bounds = await confirmation.boundingBox()
    assert(bounds && bounds.height >= 44 && bounds.width >= 44)
    assert(bounds.x >= 0 && bounds.y >= 0)
    assert(bounds.x + bounds.width <= viewport.width + 1)
    assert(bounds.y + bounds.height <= viewport.height + 1)
    await page.screenshot({ path: `${capturePrefix}-confirm-${label}.png` })
  }
  await confirmation.tap()
  await wait(
    () =>
      !goonkMobileState.heroWindow?.picked &&
      goonkMobileState.heroWindow?.slots.some(
        (item) => item.slot === 3 && item.name,
      ),
  )
  assert.equal(await attack(), startingAttack)
  assert.equal(await page.locator('.hero-artifact-actions').count(), 0)
  await slot(3).tap()
  assert.equal(await page.locator('[data-hero-cancel]').count(), 0)
  await page.locator('[data-hero-move]').tap()
  await wait(() => Boolean(goonkMobileState.heroWindow?.picked))
  await selectHeroSection('backpack')
  await slot(emptySlot).tap()
  assert(await confirmation.isEnabled())
  await page.locator('[data-hero-cancel]').tap()
  await wait(() => !goonkMobileState.heroWindow?.picked)
  assert.equal(await attack(), startingAttack)

  for (const [label, viewport] of [
    ['landscape', landscape],
    ['portrait', portrait],
  ]) {
    await page.setViewportSize(viewport)
    await wait(({ width, height }) => {
      const app = document.querySelector('#mobile-app')
      return (
        Math.abs(app.clientWidth - width) < 2 &&
        Math.abs(app.clientHeight - height) < 2
      )
    }, viewport)
    await page.screenshot({
      path: `${capturePrefix}-${label}.png`,
    })
    await selectHeroSection('classic')
    const scene = page.locator('#mobile-scene')
    await scene.waitFor({ state: 'visible' })
    const mobileView = page.locator('[data-ui=hero-mobile]')
    const buttonBounds = await mobileView.boundingBox()
    const sceneBounds = await scene.boundingBox()
    assert(
      buttonBounds && sceneBounds,
      `${label} classic view keeps its mobile switch visible`,
    )
    assert(buttonBounds.height >= 48 && buttonBounds.width >= 48)
    assert.equal(
      (await mobileView.textContent()).trim(),
      language === 'fr' ? 'Vue mobile' : 'Mobile view',
    )
    assert(buttonBounds.x + buttonBounds.width <= viewport.width + 1)
    assert(buttonBounds.y + buttonBounds.height <= viewport.height + 1)
    if (label === 'portrait')
      assert(buttonBounds.y >= sceneBounds.y + sceneBounds.height - 1)
    await page.screenshot({
      path: `${capturePrefix}-classic-${label}.png`,
    })
    await mobileView.tap()
    await page.locator('.hero-equipment-page').waitFor({ state: 'visible' })
  }
  await page
    .locator(
      '[data-hero-close]:visible, [data-ui-hero-close]:visible, .ui-modal-rail-chrome [data-ui-rail-close]:visible',
    )
    .tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.deepEqual(errors, [])
  console.log(
    'PASS native artifact transfer, attack bonus, cancel and return to the map',
  )
} finally {
  await browser.close()
}
