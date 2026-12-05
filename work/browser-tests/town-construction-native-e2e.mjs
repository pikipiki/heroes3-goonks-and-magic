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
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    engine,
    'native town construction, exact cost once, built tavern unchanged',
  )
} catch (error) {
  console.error(
    await page.evaluate(() => ({
      state: goonkMobileState?.mode,
      selected: goonkMobileState?.selectedMap,
      nav: document.querySelector('.mobile-nav')?.innerText,
    })),
  )
  throw error
} finally {
  await browser.close()
}
