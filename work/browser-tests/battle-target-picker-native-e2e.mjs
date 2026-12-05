import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { silenceTestAudio } from './silent-audio.mjs'
import { placeTroopDuringTactics } from './battle-tactics-native-interaction.mjs'

const requireQualityPackage = createRequire(
  new URL('../../tests/quality/package.json', import.meta.url),
)
const { chromium, webkit } = requireQualityPackage('playwright')
const scenario = '000 - Battle target verification'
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
                    item['options'].update({'type': 'core:christian', 'spellBook': ['core:magicArrow'], 'artifacts': {'spellbook': 'core:spellBook'}, 'secondarySkills': {'core:tactics': 'expert'}, 'army': [{'type': 'core:archer', 'amount': 20}]})
                if item.get('instanceName') == 'trainingGuard':
                    item.update({'x': 12, 'y': 9})
                    item['options']['amount'] = 50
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
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
})
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, argument) =>
  page.waitForFunction(predicate, argument, { timeout: 120000 })
const command = (...argumentsList) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...argumentsList, ...Array(6 - argumentsList.length).fill(0)],
  )

async function openBattle() {
  await silenceTestAudio(page)
  await page.addInitScript(() => {
    addEventListener('goonk-state', (event) => {
      window.battleTargetTestState = event.detail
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
    (name) => window.battleTargetTestState?.selectedMap === name,
    scenario,
  )
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.heroName)
  await command(6)
  await wait(() => goonkMobileState.heroName && goonkMobileState.turn)
  await page.evaluate(() => Module._vcmiMobilePointer(433, 281, 4))
  await wait(() => goonkMobileState.hasPath)
  await command(2)
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await placeTroopDuringTactics({ page, wait, viewport })
  await wait(() => goonkMobileState.canAct && !goonkMobileState.tacticsMode)
}

const combatSnapshot = () =>
  page.evaluate(() => {
    const { activeStack, battleUnits, heroMana, round } = goonkMobileState
    return {
      activeStack,
      heroMana,
      round,
      units: battleUnits.map(
        ({ stackId, count, x: positionX, y: positionY }) => ({
          stackId,
          count,
          x: positionX,
          y: positionY,
        }),
      ),
    }
  })

async function inspectOpponent(tapAction) {
  const before = await combatSnapshot()
  const opponent = await page.evaluate(() =>
    goonkMobileState.battleUnits.find(({ enemy }) => enemy),
  )
  assert(opponent)
  await tapAction('battle-inspect')
  await page.locator(`[data-inspect-stack="${opponent.stackId}"]`).tap()
  await wait(
    () =>
      goonkMobileState.mode === 'creature' &&
      goonkMobileState.creatureUnit?.inCombat,
  )
  const details = await page.evaluate(() => goonkMobileState.creatureUnit)
  for (const property of [
    'stackId',
    'count',
    'attack',
    'defense',
    'currentHealth',
  ]) {
    assert.equal(details[property], opponent[property], property)
  }
  await page
    .locator('[data-presentation-close]:visible, [data-ui-rail-close]:visible')
    .tap({ timeout: 5000 })
  await wait(
    () => goonkMobileState.mode === 'battle' && goonkMobileState.canAct,
  )
  assert.deepEqual(await combatSnapshot(), before)
}

try {
  await openBattle()
  const nav = page.locator('.mobile-nav')
  const tapAction = async (label) => {
    const button = nav.locator(`[data-ui=${label}]`)
    if (!(await button.isVisible()))
      await nav.locator('.ui-overflow-trigger').tap()
    await button.tap({ timeout: 5000 })
  }
  await inspectOpponent(tapAction)
  await tapAction('battle-magic')
  await wait(() => goonkMobileState.mode === 'spellbook')
  const cost = await page.evaluate(
    () =>
      goonkMobileState.spellbook.spells.find((spell) => spell.id === 15).cost,
  )
  assert(Number.isInteger(cost) && cost > 0)
  await page.locator('[data-spell="15"]').tap({ timeout: 5000 })
  await page.locator('[data-cast-spell]').tap({ timeout: 5000 })
  await wait(
    () => goonkMobileState.mode === 'battle' && goonkMobileState.spellTargeting,
  )
  assert.equal(await nav.locator('[data-ui=target]').count(), 0)
  await tapAction('targets')
  const confirm = nav.locator('[data-ui=target-picker-confirm]')
  const target = await page.evaluate(() =>
    goonkMobileState.battleCells.find(
      (cell) =>
        cell.spellTarget &&
        goonkMobileState.battleUnits.some(
          (unit) => unit.enemy && unit.x === cell.x && unit.y === cell.y,
        ),
    ),
  )
  assert(target)
  assert.equal(
    await nav.locator('[data-target-select]').inputValue(),
    target.x + ',' + target.y,
  )
  assert.equal(await confirm.isEnabled(), true)
  const selectionBounds = await confirm.boundingBox()
  assert(selectionBounds.width >= 44 && selectionBounds.height >= 44)
  const beforeCast = await page.evaluate(() => goonkMobileState.heroMana)
  assert(Number.isInteger(beforeCast) && beforeCast >= cost)
  await confirm.tap()
  await wait(
    (previousMana) =>
      goonkMobileState.mode === 'battle' &&
      !goonkMobileState.spellTargeting &&
      goonkMobileState.heroMana < previousMana,
    beforeCast,
  )
  assert.equal(await nav.locator('[data-ui=target-picker-confirm]').count(), 0)
  const afterCast = await page.evaluate(() => goonkMobileState.heroMana)
  assert.equal(afterCast, beforeCast - cost)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    engine,
    'tactical placement, read-only inspection, legal spell and native acknowledgement',
  )
} catch (error) {
  console.error(
    await page.evaluate(() => ({
      state: window.goonkMobileState?.mode,
      selected: window.goonkMobileState?.selectedMap,
      recovery: window.goonkSessionRecovery?.phase,
      nav: document.querySelector('.mobile-nav')?.innerText,
    })),
    errors,
  )
  throw error
} finally {
  await browser.close()
}
