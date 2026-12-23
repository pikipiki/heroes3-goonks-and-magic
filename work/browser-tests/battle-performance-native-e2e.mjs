import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import filesystem from 'node:fs'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { battleBudget, frameStatistics } from './battle-performance-budget.mjs'
import {
  chooseAction,
  openNativeJourney,
  separateRouteAndMove,
  startScenario,
  tapBesideHero,
} from './native-journey.mjs'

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
const journey = await openNativeJourney({
  origin,
  browserName: 'chromium',
  language: 'fr',
  viewport: { width: 390, height: 740 },
  scenario: fixture,
  prepare: (target) =>
    target.addInitScript(() =>
      localStorage.setItem('heroes-goonk.default-battle-view', 'vertical'),
    ),
})
const { page, engine, errors } = journey
const wait = (predicate, argument, timeout = 120000) =>
  page.waitForFunction(predicate, argument, { timeout })

async function openBattle() {
  await startScenario(journey, scenario)
  await separateRouteAndMove(journey)
  await tapBesideHero(journey, { right: 4, down: 0 })
  await engine.until(({ hasPath }) => hasPath, 'The engine plans the path')
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setCPUThrottlingRate', { rate: throttling })
  await startRecorder()
  await chooseAction(journey, 'Marcher')
  await engine.until(
    ({ mode, canAct, tacticsMode }) =>
      mode === 'battle' && canAct && !tacticsMode,
    'The battle starts',
  )
}

async function requirePortraitBattle() {
  const view = page.getByRole('button', { name: 'Changer la vue du combat' })
  await expect(
    view,
    'The guard measures the portrait battle used on phones',
  ).toHaveText('Vue classique')
  await expect(view).toHaveAttribute('aria-pressed', 'true')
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
  await page.getByRole('button', { name: 'Activer l’autocombat' }).tap()
  await engine.until(
    ({ mode, round }) => mode !== 'battle' || round >= 4,
    'The automatic battle reaches its fourth round',
    180000,
  )
  return stopRecorder()
}

try {
  await openBattle()
  await requirePortraitBattle()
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
  await journey.close()
}
