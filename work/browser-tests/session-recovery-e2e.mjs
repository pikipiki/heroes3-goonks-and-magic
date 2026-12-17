import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const engineName = process.env.UI_ENGINE || 'chromium'
const language = process.env.UI_LANGUAGE || 'fr'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8768'
const entryURL = `${origin}/?mobile=1`
const output = process.env.RECOVERY_CAPTURE_DIR || '/tmp/goonk-session-recovery'
const reference = process.env.RECOVERY_REFERENCE
const coldInstallTimeout = 240000
assert(
  ['chromium', 'webkit'].includes(engineName),
  'UI_ENGINE must be chromium or webkit',
)
assert(['fr', 'en'].includes(language), 'UI_LANGUAGE must be fr or en')

const scenarioName = 'Session recovery fixture'
const map = execFileSync('python3', [
  '-c',
  `import io, json, sys, zipfile
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
 for name in source.namelist():
  data = source.read(name)
  if name == 'header.json':
   header = json.loads(data)
   header['name'] = sys.argv[1]
   data = json.dumps(header).encode()
  target.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())`,
  scenarioName,
])

const viewportOptions = {
  viewport:
    process.env.UI_ORIENTATION === 'landscape'
      ? { width: 844, height: 390 }
      : { width: 390, height: 844 },
  hasTouch: true,
}
async function openBrowser() {
  const requireQuality = createRequire(
    new URL('../../tests/quality/package.json', import.meta.url),
  )
  const { webkit } = requireQuality('playwright')
  const browserType = engineName === 'chromium' ? chromium : webkit
  const launchOptions =
    engineName === 'chromium'
      ? { executablePath: process.env.CHROME_PATH, args: ['--no-sandbox'] }
      : {}
  const profile = await mkdtemp(join(tmpdir(), 'goonk-recovery-profile-'))
  const removeProfile = () => rm(profile, { recursive: true, force: true })
  const context = await browserType
    .launchPersistentContext(profile, {
      ...launchOptions,
      ...viewportOptions,
      acceptDownloads: false,
    })
    .catch(async (error) => {
      await removeProfile()
      throw error
    })
  return { context, closeBrowser: () => context.close().finally(removeProfile) }
}

const { context, closeBrowser } = await openBrowser()
const page = await context.newPage()
const errors = []
const report = { engineName, language, viewport: page.viewportSize() }
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 90000 })

async function startScenario() {
  await page.evaluate(() => Module._vcmiMobileCommand(20, 1, 0, 0, 0, 0))
  await wait(
    (name) =>
      !goonkMobileState.mapsLoading &&
      goonkMobileState.maps?.some((entry) => entry.name === name),
    scenarioName,
  )
  const index = await page.evaluate(
    (name) => goonkMobileState.maps.find((entry) => entry.name === name).index,
    scenarioName,
  )
  console.log('PASS recovery scenario is in the native catalogue')
  await page
    .locator('[data-setting=mobile-map-select] .lobby-choice-card')
    .tap()
  await page.locator(`.lobby-picker [data-choice-value="${index}"]`).tap()
  await wait(
    (name) =>
      goonkMobileState.selectedMap === name && goonkMobileState.lobbyReady,
    scenarioName,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  console.log('PASS native game started')
}

async function gameState() {
  return page.evaluate(() => ({
    hero: goonkMobileState.heroName,
    day: goonkMobileState.day,
    movement: goonkMobileState.movement,
    resources: goonkMobileState.resources,
  }))
}

try {
  await mkdir(output, { recursive: true })
  if (reference) {
    assert.match(reference, /^[a-f0-9]{7,40}$/u)
    const source = execFileSync('git', [
      'show',
      `${reference}:web/session-recovery.mjs`,
    ])
    await page.route('**/web/session-recovery.mjs*', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: source }),
    )
  }
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
  }, language)
  await silenceTestAudio(page)
  await page.goto(entryURL)
  await page.waitForFunction(
    () =>
      window.goonkSessionRecovery?.phase === 'done' &&
      ['menu', 'map'].includes(window.goonkMobileState?.mode),
    undefined,
    { timeout: coldInstallTimeout },
  )
  assert.equal(
    await page.evaluate(() => goonkMobileState.mode),
    'menu',
    'Use a fresh test origin for the first launch without a save',
  )
  assert.equal(await page.locator('html').getAttribute('lang'), language)
  report.storage = await page.evaluate(async () => ({
    temporary: Module.goonkTemporaryStorage,
    estimate: await navigator.storage.estimate(),
  }))
  assert.equal(
    report.storage.temporary,
    false,
    'Recovery needs persistent game storage',
  )
  console.log('PASS first launch without saves stays on menu')
  await page.evaluate(
    (bytes) => {
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/RecoveryFixture.vmap',
        new Uint8Array(bytes),
      )
    },
    [...map],
  )
  await startScenario()
  await wait(() => goonkAutosaveStatus?.lastSaved)
  report.saved = await gameState()
  console.log('PASS real game autosaved')
  const savedNames = await page.evaluate(() => {
    try {
      return Module.FS.readdir('/home/web_user/.local/share/vcmi/Saves')
    } catch {
      return []
    }
  })
  assert(
    savedNames.some((name) => /goonk-auto\.vsgm1$/iu.test(name)),
    `Autosave missing before reload: ${savedNames.join(',')}`,
  )
  await page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        Module.OPFS.callWorker(
          'flush',
          { root: '/home/web_user/.local/share/vcmi' },
          (error) => (error ? reject(error) : resolve()),
        )
      }),
  )
  await page.evaluate(() => {
    const worker = globalThis.opfsWorker
    if (!worker) return
    worker.terminate()
    globalThis.opfsWorker = undefined
  })

  await page.evaluate(() => {
    window.sameEngineMarker = 'keep-running-session'
  })
  if (engineName === 'chromium') {
    const protocol = await context.newCDPSession(page)
    await protocol.send('Page.setWebLifecycleState', { state: 'frozen' })
    await protocol.send('Page.setWebLifecycleState', { state: 'active' })
    await wait(() => goonkMobileState.mode === 'map')
    assert.equal(
      await page.evaluate(() => window.sameEngineMarker),
      'keep-running-session',
    )
    assert.equal(await page.evaluate(() => goonkSessionRecovery.phase), 'done')
    report.foregroundPreservedEngine = true
    console.log('PASS foreground retains running engine')
  }

  await page.goto(entryURL)
  const { quota, usage } = report.storage.estimate
  const nearQuota = engineName === 'webkit' && usage / quota > 0.9
  const webkitStorage = engineName === 'webkit'
  await wait(
    ([acceptMenu, webkit]) =>
      window.goonkSessionRecovery?.phase === 'done' &&
      (((acceptMenu ||
        (webkit &&
          sessionStorage.getItem('heroes-goonk.storage-failed') === 'true')) &&
        window.goonkMobileState?.mode === 'menu') ||
        (window.goonkMobileState?.mode === 'map' &&
          window.goonkMobileState.heroName)),
    [nearQuota, webkitStorage],
  )
  const storageFailed = await page.evaluate(
    () => sessionStorage.getItem('heroes-goonk.storage-failed') === 'true',
  )
  const saturatedStorage = nearQuota || (webkitStorage && storageFailed)
  const reopenedMode = await page.evaluate(() => goonkMobileState.mode)
  if (saturatedStorage && reopenedMode === 'menu') {
    report.warning = `WebKit storage ${usage}/${quota} is saturated (storage failure recorded: ${storageFailed}); the save was not restored`
    console.warn(`WARN ${report.warning}`)
  } else {
    assert.equal(reopenedMode, 'map')
    report.restored = await gameState()
    assert.deepEqual(report.restored, report.saved)
    assert.equal(await page.evaluate(() => window.sameEngineMarker), undefined)
    assert.equal(await page.locator('.session-recovery[open]').count(), 0)
    assert.deepEqual(errors, [])
    await page.screenshot({ path: join(output, 'resumed.png') })
    console.log('PASS reopening the public entry restores the saved game')
  }
} catch (error) {
  report.failure = error.stack
  report.state = await page.evaluate(() => ({
    mode: window.goonkMobileState?.mode,
    map: window.goonkMobileState?.selectedMap,
    lobbyReady: window.goonkMobileState?.lobbyReady,
    recovery: window.goonkSessionRecovery?.phase,
    storageStatus: sessionStorage.getItem('heroes-goonk.storage-failed'),
    installSummary: document.querySelector('[data-loading-summary]')
      ?.textContent,
    installDetail: document.querySelector('[data-loading-detail]')?.textContent,
  }))
  await page.screenshot({ path: join(output, 'failure.png') })
  throw error
} finally {
  report.errors = errors
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2))
  await closeBrowser()
}
