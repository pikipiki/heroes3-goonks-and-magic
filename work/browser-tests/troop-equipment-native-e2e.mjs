import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  chromium,
  webkit,
} from '../../tests/quality/node_modules/playwright/index.mjs'
import {
  revealNativeAction,
  selectHeroTab,
  selectNativeOption,
} from './native-ui-actions.mjs'
import { silenceTestAudio } from './silent-audio.mjs'
import { verifyRankProgression } from './troop-rank-native-check.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8767'
const output = join(
  process.env.TROOP_EQUIPMENT_OUTPUT || '/tmp/goonk-troop-equipment-native',
  browserName,
)
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const mapName = 'Troop equipment fixture'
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
  if name in ('english.json', 'french.json'):
   phrases = json.loads(data)
   phrases['mapName'] = sys.argv[1]
   data = json.dumps(phrases).encode()
  if name == 'objects.json':
   objects = json.loads(data)
   hero = next(obj for obj in objects if obj.get('instanceName') == 'goonkHero')
   hero['options']['artifacts'] = {'backpack': ['wake-of-gods.stackartifacts:warlordsBannerAttack']}
   hero['options']['army'] = [unit for unit in hero['options']['army'] if unit['type'] != 'goonk:maillemaille']
   rank_unit = next(unit for unit in hero['options']['army'] if unit['type'] != 'goonk:glouglou')
   rank_unit['type'] = 'core:archer'
   data = json.dumps(objects).encode()
  target.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())`,
  mapName,
])

await mkdir(output, { recursive: true })
const browser = await (browserName === 'webkit' ? webkit : chromium).launch()
const viewport = { width: 844, height: 390 }
const page = await browser.newPage({ viewport, hasTouch: true })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, parameters) =>
  page.waitForFunction(predicate, parameters, { timeout: 120000 })
const troopEquipment = () =>
  page.evaluate(() => goonkMobileState.troopEquipment)

async function startScenario() {
  await silenceTestAudio(page)
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
  }, language)
  const manifest = await page.request.get(`${origin}/engine-build.json`)
  assert(manifest.ok())
  if (siteRoot) {
    assert.deepEqual(
      await manifest.body(),
      await readFile(join(siteRoot, 'engine-build.json')),
    )
  }
  await page.goto(`${origin}/?mobile=1`)
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  assert.equal(await page.locator('html').getAttribute('lang'), language)
  await page.evaluate(
    (bytes) => {
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/TroopEquipmentFixture.vmap',
        new Uint8Array(bytes),
      )
      Module._vcmiMobileCommand(20, 1, 0, 0, 0, 0)
    },
    [...map],
  )
  await wait(
    (name) =>
      goonkMobileState.lobbyReady &&
      goonkMobileState.maps?.some((candidate) => candidate.name === name),
    mapName,
  )
  const scenario = await page.evaluate(
    (name) =>
      goonkMobileState.maps.find((candidate) => candidate.name === name),
    mapName,
  )
  await page
    .locator('[data-setting=mobile-map-select] .lobby-choice-card')
    .tap()
  await page
    .locator(`.lobby-picker [data-choice-value="${scenario.index}"]`)
    .tap()
  await wait(
    (name) =>
      goonkMobileState.lobbyReady && goonkMobileState.selectedMap === name,
    mapName,
  )
  await page.evaluate(() => Module._vcmiMobileCommand(109, 1, 1, 0, 0, 0))
  await wait(() => goonkMobileState.wogOptions?.[1] === 1)
  await page.locator('.lobby-footer [data-ui=begin]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  await (await revealNativeAction(page, '[data-ui=heroes]')).tap()
  await wait(
    () =>
      goonkMobileState.mode === 'hero' &&
      goonkMobileState.troopEquipment?.troops?.length,
  )
  await page.locator('.hero-equipment-page').waitFor()
  await selectHeroTab(page, 'army')
  return manifest.json()
}

async function verifySplitControls(sourceSlot) {
  const army = await page.evaluate(() =>
    goonkMobileState.armies.find(
      (candidate) => candidate.id === goonkMobileState.heroWindow.id,
    ),
  )
  const source = army?.slots[sourceSlot]
  const destination = Array.from({ length: 7 }, (_unused, index) => index).find(
    (index) => !army?.slots[index],
  )
  assert(source?.count > 2 && destination !== undefined)
  const editor = page.locator('#hero-army-split-num')
  const toggle = page.locator('.hero-army-split-toggle')
  const selectSlot = (slot) =>
    page.locator(`[data-army-slot="${slot}"] .hero-army-slot-num`).tap()

  assert.equal(await editor.count(), 0)
  await selectSlot(sourceSlot)
  await toggle.tap()
  await editor.waitFor()
  await toggle.tap()
  await editor.waitFor({ state: 'detached' })
  await toggle.tap()
  await editor.fill('2')
  await selectSlot(destination)
  await wait(
    ({ armyId, sourceSlot, destination, previousCount, creatureId }) => {
      const current = goonkMobileState.armies.find(
        (candidate) => candidate.id === armyId,
      )
      return (
        current?.slots[sourceSlot]?.count === previousCount - 2 &&
        current.slots[destination]?.count === 2 &&
        current.slots[destination]?.id === creatureId
      )
    },
    {
      armyId: army.id,
      sourceSlot,
      destination,
      previousCount: source.count,
      creatureId: source.id,
    },
  )
  await editor.waitFor({ state: 'detached' })
}

try {
  const engine = await startScenario()
  const baseline = await troopEquipment()
  const troop = baseline.troops.find((unit) => unit.key === 'goonk:glouglou')
  assert(troop, 'The fixture starts with Bobope')
  const banner = troop.inventory.find((item) =>
    /Attack|Attaque/i.test(item.name),
  )
  assert(banner, 'The attack banner is in the troop inventory')
  const archer = baseline.troops.find((unit) => unit.key === 'core:archer')
  assert(archer, 'The fixture starts with an Archer that has rank abilities')
  const ranks = await verifyRankProgression({
    page,
    troop: archer,
    output,
    viewport,
  })
  assert(ranks.some((rank) => rank.bonuses.length > 0))
  await selectHeroTab(page, 'worn')
  await selectHeroTab(page, 'army')

  const panel = page.locator('.troop-equipment-page')
  const openEquipment = async () => {
    assert.equal(await panel.count(), 0)
    const trigger = page.locator('[data-hero-troop-equipment]')
    if (!(await trigger.isVisible())) {
      await page.locator('.hero-army-dock-tools .ui-overflow-trigger').tap()
    }
    await trigger.tap()
    await panel.waitFor()
    assert.equal(await panel.count(), 1)
    await selectNativeOption(
      page,
      '.troop-equipment-page [data-troop-select]',
      troop.slot,
    )
  }
  const closeEquipment = async () => {
    await panel.locator('[data-troop-back]').tap()
    await panel.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => goonkMobileState.mode), 'hero')
  }
  const selectedAttack = (equipment) =>
    equipment.troops.find((unit) => unit.slot === troop.slot).attack
  const otherAttacks = (equipment) =>
    equipment.troops
      .filter((unit) => unit.slot !== troop.slot)
      .map((unit) => unit.attack)

  await openEquipment()
  await panel.locator(`[data-troop-item="${banner.id}"]`).tap()
  await panel.locator('[data-troop-confirm]').tap()
  await wait(
    ({ slot, itemId }) =>
      goonkMobileState.troopEquipment.troops.some(
        (unit) => unit.slot === slot && unit.equipped?.id === itemId,
      ),
    { slot: troop.slot, itemId: banner.id },
  )
  const equipped = await troopEquipment()
  assert(selectedAttack(equipped) > troop.attack)
  assert.deepEqual(otherAttacks(equipped), otherAttacks(baseline))
  await closeEquipment()

  await openEquipment()
  await panel.locator('[data-troop-remove]').tap()
  await panel.locator('[data-troop-confirm]').tap()
  await wait(
    (slot) =>
      goonkMobileState.troopEquipment.troops.some(
        (unit) => unit.slot === slot && !unit.equipped,
      ),
    troop.slot,
  )
  const restored = await troopEquipment()
  assert.equal(selectedAttack(restored), troop.attack)
  await closeEquipment()
  await verifySplitControls(troop.slot)
  await page
    .locator(
      '[data-hero-close]:visible, [data-ui-hero-close]:visible, .ui-modal-rail-chrome [data-ui-rail-close]:visible',
    )
    .first()
    .tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.equal(await panel.count(), 0)
  assert.deepEqual(errors, [])

  await writeFile(
    join(output, 'result.json'),
    JSON.stringify(
      {
        browserName,
        language,
        viewport,
        engine,
        ranks,
        attack: {
          initial: troop.attack,
          equipped: selectedAttack(equipped),
          restored: selectedAttack(restored),
        },
        errors,
      },
      null,
      2,
    ),
  )
} catch (error) {
  const state = await page
    .evaluate(() => ({
      path: location.pathname,
      isolated: crossOriginIsolated,
      hostingStatus: document.querySelector('#hosting-status')?.textContent,
      mode: window.goonkMobileState?.mode,
      recovery: window.goonkSessionRecovery?.phase,
      lobbyReady: window.goonkMobileState?.lobbyReady,
    }))
    .catch(() => null)
  console.error(JSON.stringify({ state, errors }))
  throw error
} finally {
  await browser.close()
}
