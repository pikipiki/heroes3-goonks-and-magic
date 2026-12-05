import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { silenceTestAudio } from './silent-audio.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium, webkit } = requireQualityPackage('playwright')
const scenario = '000 - Construction verification'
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
            town = next(item for item in objects if item.get('instanceName') == 'goonkTown')
            town['options']['buildings']['allOf'].extend(['goonk:dwellingLvl8', 'goonk:dwellingUpLvl8'])
            data = json.dumps(objects).encode()
        result.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())
`,
  scenario,
])

const engine = process.env.BROWSER || 'chromium'
assert(
  ['chromium', 'webkit'].includes(engine),
  `Unsupported browser: ${engine}`,
)
const language = engine === 'webkit' ? 'fr' : 'en'
const viewport =
  engine === 'webkit'
    ? { width: 844, height: 390 }
    : { width: 390, height: 844 }
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8783'
const browser = await (engine === 'webkit' ? webkit : chromium).launch({
  executablePath: process.env.CHROME_PATH,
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

async function openTown() {
  await silenceTestAudio(page)
  await page.addInitScript(() => {
    addEventListener('goonk-state', (event) => {
      window.constructionTestState = event.detail
    })
  })
  await page.addInitScript((language) => {
    localStorage.setItem('heroes-goonk.language', language)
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
    (name) => window.constructionTestState?.selectedMap === name,
    scenario,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  await command(5, 0)
  await wait(() => goonkMobileState.mode === 'town')
}

async function openDwelling(dwellingKey) {
  const dwelling = await page.evaluate(
    (key) =>
      goonkMobileState.buildings.find(
        (building) => building.key === key && building.built,
      ),
    dwellingKey,
  )
  assert(dwelling, `The map fixture has a completed ${dwellingKey} dwelling`)
  await page.locator('[data-ui=build]').filter({ visible: true }).tap()
  await page.locator('[data-building-tab=built]').tap()
  await page.locator(`[data-building-id="${dwelling.id}"]`).tap()
  await page.locator('[data-building-action]').tap()
  await wait(() => goonkMobileState.mode === 'recruit')
}

async function verifyEvolutionRecruitment(resources) {
  await openDwelling('goonk:dwellingLvl8')
  const creatures = await page.evaluate(() =>
    goonkMobileState.previewUnits.map((creature) => ({
      id: creature.id,
      key: creature.key,
    })),
  )
  assert.deepEqual(creatures.map((creature) => creature.key).sort(), [
    'goonk:adibou',
    'goonk:adibouRoyal',
  ])
  for (const creature of creatures) {
    const option = page.locator('.recruit-variants [data-variant]').filter({
      has: page.locator(`[data-creature-portrait="${creature.id}"]`),
    })
    await option.tap()
    await wait(
      (creatureId) => goonkMobileState.recruitUnit.id === creatureId,
      creature.id,
    )
    assert.equal(await option.getAttribute('aria-pressed'), 'true')
    assert(
      await page
        .locator(`[data-preview-creature="${creature.id}"]`)
        .isVisible(),
    )
  }
  await verifyPurchaseControlsAndClose(resources)
}

async function verifySolitaryRecruitment(resources) {
  await page.setViewportSize({ width: 1180, height: 820 })
  await openDwelling('goonk:dwellingLvl1')
  await wait(() => goonkMobileState.recruitUnit?.key === 'goonk:paingpaing')
  const panel = page.locator('.recruitment-view[data-variant-count="1"]')
  const stageSelector =
    '.recruitment-view .creature-stage canvas[data-preview-creature]'
  await wait(
    (selector) => document.querySelector(selector)?._previewVersion > 0,
    stageSelector,
  )
  assert.equal(await panel.locator('.recruit-variants').count(), 0)
  const [canvas, description] = await Promise.all([
    panel.locator('.creature-stage canvas').boundingBox(),
    panel.locator('.recruit-description').boundingBox(),
  ])
  assert(canvas && description)
  assert(
    Math.abs(canvas.width - 286.25) <= 2,
    'The solitary portrait has its native iPad landscape width',
  )
  assert(
    canvas.height >= description.height - 2,
    'The animation fills the landscape column',
  )
  await verifyPurchaseControlsAndClose(resources)
}

async function verifyPurchaseControlsAndClose(resources) {
  const quantity = await page.locator('#recruit-number').boundingBox()
  const actions = await page.locator('.ui-recruit-actions').boundingBox()
  assert(quantity && actions)
  assert(quantity.width >= 48 && quantity.height >= 48)
  assert(quantity.y + quantity.height <= actions.y + 1)
  await page.locator('[data-ui=cancel-recruit]').filter({ visible: true }).tap()
  await wait(() => goonkMobileState.mode === 'town')
  await page.locator('.recruitment-view').waitFor({ state: 'detached' })
  assert.deepEqual(
    await page.evaluate(() => goonkMobileState.resources),
    resources,
  )
}

try {
  await openTown()
  const guildState = () =>
    page.evaluate(() => ({
      guild: goonkMobileState.buildings.find(
        (building) => building.key === 'goonk:mageGuild1',
      ),
      tavern: goonkMobileState.buildings.find(
        (building) => building.key === 'goonk:tavern',
      ),
      resources: goonkMobileState.resources,
    }))
  const initial = await guildState()
  assert(initial.guild?.allowed && !initial.guild.built)
  assert(initial.tavern?.built)
  const openButton = page.locator('[data-ui=build]').filter({ visible: true })
  await openButton.tap({ timeout: 5000 })
  const guildTile = page.locator(`[data-building-id="${initial.guild.id}"]`)
  await page.locator('[data-building-tab=built]').tap()
  await guildTile.waitFor({ state: 'detached' })
  await page.locator('[data-building-tab=unbuilt]').tap()
  await guildTile.tap()
  await page.locator('[data-building-action]').tap()
  await wait(() =>
    goonkMobileState.buildings.some(
      (building) => building.key === 'goonk:mageGuild1' && building.built,
    ),
  )
  await page.locator('.mobile-sheet').waitFor({ state: 'hidden' })
  const result = await guildState()
  assert.equal(await page.evaluate(() => goonkMobileState.mode), 'town')
  assert.equal(result.guild.built, true)
  assert.deepEqual(
    result.resources,
    initial.resources.map(
      (value, index) => value - (initial.guild.cost[index] || 0),
    ),
  )
  assert.deepEqual(result.tavern, initial.tavern)
  await verifyEvolutionRecruitment(result.resources)
  await verifySolitaryRecruitment(result.resources)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    engine,
    'native construction charged once and both recruitment layouts left resources intact',
  )
} catch (error) {
  console.error(
    await page.evaluate(() => ({
      state: window.goonkMobileState?.mode,
      selected: window.goonkMobileState?.selectedMap,
      nav: document.querySelector('.mobile-nav')?.innerText,
      url: location.href,
    })),
  )
  throw error
} finally {
  await browser.close()
}
