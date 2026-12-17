import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import filesystem from 'node:fs'
import { createRequire } from 'node:module'
import { silenceTestAudio } from './silent-audio.mjs'
import { battleBudget, frameStatistics } from './battle-performance-budget.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium } = requireQualityPackage('playwright')
const scenario = '000 - Battle performance guard'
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
            objects = [item for item in json.loads(data) if item.get('instanceName') != 'trainingOgre']
            for item in objects:
                if item.get('instanceName') == 'goonkHero':
                    item.update({'x': 8, 'y': 9})
                    item['options'].update({'type': 'core:christian', 'army': [{'type': 'core:pikeman', 'amount': 20}, {'type': 'core:archer', 'amount': 10}, {'type': 'core:griffin', 'amount': 6}]})
                if item.get('instanceName') == 'trainingGuard':
                    item.update({'x': 12, 'y': 9})
                    item['options']['amount'] = 60
            data = json.dumps(objects).encode()
        result.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())
`,
  scenario,
])

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8783'
const reportPath = process.env.BATTLE_PERFORMANCE_REPORT || ''
const throttling = Number(process.env.BATTLE_CPU_THROTTLING || 4)
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
})
const page = await browser.newPage({
  viewport: { width: 390, height: 740 },
  hasTouch: true,
})
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument, timeout = 120000) =>
  page.waitForFunction(predicate, argument, { timeout })
const command = (...values) =>
  page.evaluate(
    (list) => Module._vcmiMobileCommand(...list),
    [...values, ...Array(6 - values.length).fill(0)],
  )

async function openBattle() {
  await silenceTestAudio(page)
  await page.addInitScript(() => {
    localStorage.setItem('heroes-goonk.language', 'fr')
    localStorage.setItem('heroes-goonk.default-battle-view', 'vertical')
  })
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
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
  await wait((name) => goonkMobileState.selectedMap === name, scenario)
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  await command(6)
  await wait(() => goonkMobileState.turn)
  await page.evaluate(() => Module._vcmiMobilePointer(433, 281, 4))
  await wait(() => goonkMobileState.hasPath)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: throttling })
  await startRecorder()
  await command(2)
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await wait(() => goonkMobileState.canAct && !goonkMobileState.tacticsMode)
}

async function readCounters() {
  await page.evaluate(() => {
    window.goonkPerformanceCounters = null
    Module._vcmiMobilePerformanceCounters()
  })
  await wait(() => window.goonkPerformanceCounters)
  return page.evaluate(() => window.goonkPerformanceCounters)
}

async function startRecorder() {
  await page.evaluate(() => {
    const record = { frames: [], states: 0, started: performance.now() }
    let last = performance.now()
    const tick = (now) => {
      record.frames.push(now - last)
      last = now
      if (!record.stopped) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
    addEventListener('goonk-state', () => {
      record.states += 1
    })
    window.goonkBattleRecord = record
  })
}

async function stopRecorder() {
  return page.evaluate(() => {
    const record = window.goonkBattleRecord
    record.stopped = true
    return {
      frames: record.frames.slice(1),
      states: record.states,
      seconds: (performance.now() - record.started) / 1000,
    }
  })
}

async function waitForWarmAnimations() {
  await page.waitForFunction(
    () => {
      Module._vcmiMobilePerformanceCounters()
      return window.goonkPerformanceCounters?.animationsWarm === true
    },
    undefined,
    { timeout: 120000, polling: 250 },
  )
}

async function playAutomaticBattle() {
  await command(44, 1)
  await wait(
    () => goonkMobileState.mode !== 'battle' || goonkMobileState.round >= 4,
    undefined,
    180000,
  )
  return stopRecorder()
}

try {
  await openBattle().catch(async (error) => {
    console.log(
      'STATE',
      JSON.stringify(
        await page.evaluate(() => ({
          mode: goonkMobileState?.mode,
          ready: goonkMobileState?.lobbyReady,
          maps: goonkMobileState?.maps?.map((map) => map.name),
        })),
      ),
    )
    throw error
  })
  assert.equal(
    await page.locator('#mobile-app').getAttribute('data-vertical-battle'),
    'true',
    'The guard measures the portrait battle used on phones',
  )
  await waitForWarmAnimations()
  const opening = frameStatistics((await stopRecorder()).frames)
  await readCounters()
  await startRecorder()
  const run = await playAutomaticBattle()
  const counters = await readCounters()
  const report = {
    throttling,
    counters,
    states: run.states,
    seconds: run.seconds,
    statesPerSecond: run.states / run.seconds,
    ...frameStatistics(run.frames),
    opening,
  }
  if (reportPath)
    filesystem.writeFileSync(reportPath, JSON.stringify(report, null, 2))
  console.log('BATTLE PERFORMANCE', JSON.stringify(report))
  assert.equal(counters.lateFrameLoads, 0, 'No creature frame loads mid-action')
  assert(counters.atlasReusedTiles > 0, 'The creature atlas reuses tiles')
  assert(
    report.statesPerSecond <= battleBudget.statesPerSecond,
    'Mobile state is published at most a few times per second',
  )
  assert(
    report.slowFrameRatio <= battleBudget.slowFrameRatio,
    'At most 5 % of frames over 50 ms',
  )
  assert(report.longFrames <= battleBudget.longFrames, 'Few frames over 100 ms')
  assert(report.p95 <= battleBudget.p95, '95 % of frames within budget')
  assert(
    opening.longFrames <= battleBudget.openingLongFrames,
    'The battle opening spreads its preparation over several frames',
  )
  assert(
    opening.max <= battleBudget.openingMax,
    'No long freeze while the battle opens',
  )
  assert.deepEqual(errors, [])
  console.log('PASS battle performance budget')
} finally {
  await browser.close()
}
