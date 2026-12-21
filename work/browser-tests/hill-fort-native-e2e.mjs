import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'
import { readCompletedNativeSave } from './native-save-completed.mjs'

const fixture = execFileSync('python3', [
  '-c',
  `import importlib.util, io, json, sys, zipfile
with zipfile.ZipFile('maps/000-Goonk.vmap') as source:
 entries = {name: source.read(name) for name in source.namelist()}
objects = [obj for obj in json.loads(entries['objects.json']) if obj['instanceName'] in ['goonkTown','goonkHero','enemyTown']]
hero = next(obj for obj in objects if obj['instanceName'] == 'goonkHero')
hero['options']['army'] = [{'type': creature, 'amount': 2} for creature in ['tum-era:eraCreature265', 'tum-era:eraCreature266', 'core:crystalDragon']]
objects.append({'type':'core:hillFort','subtype':'core:object','instanceName':'upgradeHillFort','x':10,'y':11,'l':0,'template':{'animation':'AVXhilg0.def','mask':['A'],'visitableFrom':['+++','+-+','+++']},'options':{}})
entries['objects.json'] = json.dumps(objects).encode()
header = json.loads(entries['header.json'])
header['name'] = '000 - Hill Fort validation'
entries['header.json'] = json.dumps(header).encode()
for name in ['english.json', 'french.json']:
 translation = json.loads(entries[name])
 translation['mapName'] = header['name']
 entries[name] = json.dumps(translation).encode()
spec = importlib.util.spec_from_file_location('normalizer', 'scripts/normalize-map-instances.py')
normalizer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalizer)
output = io.BytesIO()
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as target:
 for name, data in normalizer.normalize(entries).items():
  target.writestr(name, data)
sys.stdout.buffer.write(output.getvalue())`,
])

const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8767'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const browser = await engine.launch()
const portrait = { width: 390, height: 844 }
const page = await browser.newPage({ viewport: portrait, hasTouch: true, reducedMotion: 'reduce' })
const errors = []
const transportDiagnostics = []
page.on('requestfailed', (request) => transportDiagnostics.push([request.url(), request.failure()?.errorText]))
page.on('response', (response) => {
  if (response.status() >= 400) transportDiagnostics.push([response.url(), response.status()])
})
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 90000 })
const command = (...args) =>
  page.evaluate((options) => Module._vcmiMobileCommand(...options), args)
const state = () =>
  page.evaluate(() => ({
    ...goonkMobileState,
    hillFort: window.testHillFort?.quote,
    hillFortOperation: window.testHillFort?.operation,
  }))
const panel = page.locator('.hill-fort')
const slot = (number) => panel.locator(`[data-hill-fort-slot="${number}"]`)
const primary = panel.locator('[data-hill-fort-upgrade]')
const secondary = panel.locator('[data-hill-fort-secondary]')

async function openHillFort() {
  await silenceTestAudio(page)
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
    window.testHillFort = null
    window.addEventListener('goonk-hill-fort', (event) => {
      window.testHillFort = event.detail
    })
  }, language)
  const manifest = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/asset-manifest.json',
  )
  await page.goto(`${origin}/?mobile=1`)
  const response = await manifest
  assert.ok(response.ok(), 'Asset manifest responds successfully')
  assert.equal(await response.finished(), null, 'Asset manifest download completes before the scenario')
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  const loadPath = process.env.HILL_FORT_SAVE_INPUT
  const savePath = process.env.HILL_FORT_SAVE_OUTPUT
  const bytes = loadPath ? readFileSync(loadPath) : fixture
  const relative = loadPath ? 'Saves/Hill-Fort-Visual.vsgm1' : 'Maps/001-Goonks.vmap'
  await page.evaluate(({ payload, target }) => {
    const dataRoot = '/home/web_user/.local/share/vcmi/'
    if (target.startsWith('Saves/')) Module.FS.mkdirTree(dataRoot + 'Saves')
    Module.FS.writeFile(dataRoot + target, new Uint8Array(payload))
  }, { payload: [...bytes], target: relative })
  if (loadPath) {
    await command(23)
    await wait(() => goonkMobileState.mode === 'load' && goonkMobileState.lobbyReady && goonkMobileState.maps?.length)
    const selection = (await state()).maps.find((item) => /Hill-Fort-Visual/i.test(item.file))
    assert.ok(selection, 'Shared native save is visible in the load picker')
    await command(27, selection.index)
    await wait((index) => goonkMobileState.selectedIndex === index, selection.index)
  } else {
    await command(20, 1)
    await wait(() => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady)
    await command(21)
    await wait(() => goonkMobileState.selectedMap === '000 - Hill Fort validation')
  }
  await command(22)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  if (savePath) {
    writeFileSync(savePath, await readCompletedNativeSave(page, command))
    console.log('PASS generated native Hill Fort comparison seed')
    return false
  }
  await command(29, 0)
  await command(6)
  await wait(() => goonkMobileState.mapOverview?.view?.w > 0)
  await page.evaluate(() => {
    const view = goonkMobileState.mapOverview.view
    Module._vcmiMobilePointer(view.x + view.w / 2 + 64, view.y + view.h / 2, 1)
  })
  await wait(() => goonkMobileState.hasPath)
  await command(2)
  await wait(() => window.testHillFort?.quote?.units?.length === 3)
  await panel.waitFor()
  return true
}

async function checkViewport(viewport) {
  await page.setViewportSize(viewport)
  await wait(({ width, height }) => {
    const app = document.querySelector('#mobile-app')
    const footer = document.querySelector('.hill-fort footer')
    return (
      app?.clientWidth === width &&
      app.clientHeight === height &&
      footer?.getBoundingClientRect().bottom <= height + 1
    )
  }, viewport)
  const layout = await panel.evaluate(async (section) => {
    const animations = section.getAnimations({ subtree: true })
      .filter((animation) => animation.effect?.getTiming().iterations !== Infinity)
    await Promise.allSettled(animations.map((animation) => animation.finished))
    const app = section.closest('#mobile-app')
    const bounds = section.getBoundingClientRect()
    const chrome = app.querySelector('.mobile-top').getBoundingClientRect()
    const title = section.querySelector('header').getBoundingClientRect()
    const roster = section.querySelector('.hill-fort__roster')
    const footer = section.querySelector('footer').getBoundingClientRect()
    return {
      app: app.getBoundingClientRect().toJSON(),
      panel: bounds.toJSON(),
      chrome: chrome.toJSON(),
      title: title.toJSON(),
      roster: roster.getBoundingClientRect().toJSON(),
      horizontalOverflow: roster.scrollWidth > roster.clientWidth + 1,
      footer: footer.toJSON(),
      nativeActions: app.querySelector('.mobile-nav') !== null,
    }
  })
  assert.equal(layout.nativeActions, false)
  assert.equal(layout.horizontalOverflow, false)
  assert(Math.abs(layout.panel.bottom - layout.app.bottom) <= 1)
  assert(layout.panel.bottom - layout.footer.bottom <= 12)
  if (viewport.width > viewport.height) {
    assert(Math.abs(layout.panel.top - layout.app.top) <= 1)
    assert(Math.abs(layout.roster.top - layout.panel.top) <= 2)
    assert(Math.abs(layout.title.left - layout.chrome.left) <= 1)
    assert(Math.abs(layout.title.top - layout.chrome.bottom) <= 4)
  } else {
    assert(Math.abs(layout.panel.top - layout.chrome.bottom) <= 1)
  }
}

async function exerciseHillFort() {
  if (!(await openHillFort())) return
  const before = await state()
  const [first, middle, last] = before.hillFort.units
  assert(first.available && middle.available && last.available)
  assert(await primary.isDisabled())
  await secondary.tap()
  assert(await slot(middle.slot).isChecked())
  await slot(middle.slot).uncheck()
  await primary.tap()
  await secondary.tap()
  assert.equal((await state()).hillFort.hash, before.hillFort.hash)
  await primary.tap()
  for (const viewport of [
    portrait,
    { width: 568, height: 280 },
    { width: 844, height: 390 },
  ]) {
    await checkViewport(viewport)
    if (process.env.UI_CAPTURE_DIR)
      await page.screenshot({
        animations: 'disabled',
        caret: 'hide',
        path: resolve(
          process.env.UI_CAPTURE_DIR,
          `hill-fort-${language}-${viewport.width}.png`,
        ),
      })
  }
  await primary.tap()
  await wait(() => window.testHillFort?.operation?.status === 'done')
  const after = await state()
  assert.equal(after.hillFortOperation.completedSteps, 2)
  assert.deepEqual(
    after.hillFort.units.map((unit) => unit.id),
    [first.targetId, middle.id, last.targetId],
  )
  assert.deepEqual(
    after.hillFort.units.map((unit) => unit.count),
    [first.count, middle.count, last.count],
  )
  for (const [index, amount] of before.resources.entries()) {
    assert.equal(
      amount - after.resources[index],
      (first.cost[index] || 0) + (last.cost[index] || 0),
    )
  }
  await panel.locator('[data-hill-fort-close]').tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    engine.name(),
    language,
    'Hill Fort selection, costs, cancel, rotation and close',
  )
}

try {
  await exerciseHillFort()
} catch (error) {
  console.error(
    await page
      .evaluate(() => ({
        mode: window.goonkMobileState?.mode,
        operation: window.testHillFort?.operation,
        text: document.body.innerText.slice(-800),
      }))
      .catch(() => null),
  )
  console.error({ pageErrors: errors, requestDiagnostics: transportDiagnostics.slice(-15) })
  throw error
} finally {
  await browser.close()
}
