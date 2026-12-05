import { chromium, webkit } from 'playwright-core'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'
const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8993'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const output =
  process.env.ARMY_UPGRADE_OUTPUT || '/tmp/goonk-army-upgrade-native'
await mkdir(output, { recursive: true })
const browser = await (browserName === 'webkit' ? webkit : chromium).launch({
  headless: true,
})
const page = await browser.newPage({
  viewport: { width: 430, height: 873 },
  hasTouch: true,
})
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
const wait = (predicate, parameters) =>
  page.waitForFunction(predicate, parameters, { timeout: 120000 })
const command = (...parameters) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...parameters, ...Array(6 - parameters.length).fill(0)],
  )

async function mountArmyMap() {
  const bytes = execFileSync('python3', [
    '-c',
    String.raw`
import importlib.util
import io
import json
import sys
import zipfile

with zipfile.ZipFile('maps/000-Goonk.vmap') as archive:
    entries = {name: archive.read(name) for name in archive.namelist()}

objects = [
    entry for entry in json.loads(entries['objects.json'])
    if entry['instanceName'] in ('goonkHero', 'goonkTown', 'enemyTown')
]
town = next(entry for entry in objects if entry['instanceName'] == 'goonkTown')
hero = next(entry for entry in objects if entry['instanceName'] == 'goonkHero')
town['subtype'] = 'goonk:goonk'
town['options']['buildings'] = {'allOf': [
    'goonk:villageHall', 'goonk:tavern', 'goonk:fort',
    'goonk:dwellingLvl1', 'goonk:dwellingUpLvl1', 'goonk:dwellingUp2Lvl1',
]}
town['options']['army'] = [
    {'type': 'goonk:paingpaing', 'amount': 5},
    {'type': 'goonk:paingpaingRoyal', 'amount': 3},
]
hero['y'] = town['y']
hero['options']['army'] = [{'type': 'goonk:paingpaing', 'amount': 2}]
entries['objects.json'] = json.dumps(objects).encode()
header = json.loads(entries['header.json'])
header['name'] = '000 - Preview focus'
entries['header.json'] = json.dumps(header).encode()
for name in ('english.json', 'french.json'):
    translation = json.loads(entries[name])
    translation['mapName'] = header['name']
    entries[name] = json.dumps(translation).encode()

spec = importlib.util.spec_from_file_location('normalize', 'scripts/normalize-map-instances.py')
normalizer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalizer)
output = io.BytesIO()
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
    for name, data in normalizer.normalize(entries).items():
        archive.writestr(name, data)
sys.stdout.buffer.write(output.getvalue())
`,
  ])
  await page.evaluate(
    (bytes) =>
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/003-Goonks-WoG.vmap',
        new Uint8Array(bytes),
      ),
    [...bytes],
  )
}

async function enterTown() {
  await silenceTestAudio(page)
  await page.addInitScript(
    (locale) => localStorage.setItem('heroes-goonk.language', locale),
    'en',
  )
  if (siteRoot) {
    const manifest = await page.request.get(`${origin}/engine-build.json`)
    assert(manifest.ok())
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
  assert.equal(await page.locator('html').getAttribute('lang'), 'en')
  await mountArmyMap()
  await command(20, 1)
  await wait(
    () =>
      goonkMobileState.mode === 'lobby' &&
      goonkMobileState.maps?.some(
        (map) => map.name === '000 - Preview focus',
      ) &&
      goonkMobileState.lobbyReady,
  )
  const mapIndex = await page.evaluate(
    () =>
      goonkMobileState.maps.find((map) => map.name === '000 - Preview focus')
        .index,
  )
  await page
    .locator('#mobile-map-select')
    .selectOption(String(mapIndex), { force: true })
  await wait(() => goonkMobileState.selectedMap === '000 - Preview focus')
  await command(22)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  await command(5, 0)
  await wait(() => goonkMobileState.mode === 'town')
}

async function checkQuote(army) {
  const openArmy = page.locator('[data-ui=army]')
  if (!(await openArmy.isVisible()))
    await page.locator('.mobile-nav > .ui-overflow-trigger').tap()
  await openArmy.tap()
  const before = await page.evaluate(
    (armyId) => ({
      resources: goonkMobileState.resources,
      army: goonkMobileState.armies.find(
        (candidate) => candidate.id === armyId,
      ),
    }),
    army.id,
  )
  const upgrade = page
    .locator('.army-roster')
    .filter({ has: page.locator(`[data-army="${army.id}"]`) })
    .locator('.army-upgrade-all')
  await upgrade.click()
  await wait(
    (armyId) => goonkMobileState.armyUpgradeQuote?.armyId === armyId,
    army.id,
  )
  const quote = await page.evaluate(() => goonkMobileState.armyUpgradeQuote)
  assert(quote.units.length)
  assert(
    quote.units.every((unit) => /Emperor/.test(unit.name)),
    JSON.stringify(quote),
  )
  let expected = 0
  for (const slot of before.army.slots.filter(Boolean))
    expected += (slot.name === 'Paingpaing' ? 152 - 70 : 152 - 98) * slot.count
  assert.equal(quote.cost[6], expected, 'Sum of every intermediate evolution')
  assert.deepEqual(
    await page.evaluate(() => goonkMobileState.resources),
    before.resources,
    'Quote is free',
  )
  await page
    .locator(
      '.army-upgrades-page .ui-header-close-control:visible, [data-army-upgrade-cancel]:visible',
    )
    .first()
    .click()
  await page.locator('.army-upgrades-page').waitFor({ state: 'detached' })
  assert.deepEqual(
    await page.evaluate(() => goonkMobileState.resources),
    before.resources,
    'Cancel is free',
  )
  await command(121, army.id)
  await wait(
    (armyId) => goonkMobileState.armyUpgradeQuote?.armyId === armyId,
    army.id,
  )
  await command(122, army.id, quote.hash + 1)
  await wait(() => goonkMobileState.armyUpgradeQuote?.status === 'changed')
  assert.deepEqual(
    await page.evaluate(() => goonkMobileState.resources),
    before.resources,
    'Stale confirmation spends nothing',
  )
  return { before, quote, upgrade }
}

async function payAndVerify(army, expectedSteps, { before, quote, upgrade }) {
  await upgrade.click()
  await page.locator('[data-army-upgrade-confirm]').waitFor()
  await page.waitForFunction(
    () => !document.querySelector('[data-army-upgrade-confirm]').disabled,
  )
  await page.locator('[data-army-upgrade-confirm]').click()
  await wait(
    (armyId) =>
      goonkMobileState.armyUpgradeOperation?.armyId === armyId &&
      goonkMobileState.armyUpgradeOperation?.status === 'done',
    army.id,
  )
  const after = await page.evaluate(() => ({
    resources: goonkMobileState.resources,
    army: goonkMobileState.armies.find(
      (candidate) =>
        candidate.id === goonkMobileState.armyUpgradeOperation.armyId,
    ),
    operation: goonkMobileState.armyUpgradeOperation,
  }))
  assert.equal(after.operation.completedSteps, expectedSteps)
  for (
    let resourceIndex = 0;
    resourceIndex < before.resources.length;
    resourceIndex++
  )
    assert.equal(
      before.resources[resourceIndex] - after.resources[resourceIndex],
      quote.cost[resourceIndex] || 0,
      'Exact total resource ' + resourceIndex,
    )
  for (const unit of quote.units) {
    assert.equal(after.army.slots[unit.slot].id, unit.id)
    assert.equal(after.army.slots[unit.slot].count, unit.count)
  }
  assert.equal(
    after.army.slots.filter(Boolean).length,
    before.army.slots.filter(Boolean).length,
    'Split formations retained',
  )
  await command(121, army.id)
  await wait(
    (armyId) =>
      goonkMobileState.armyUpgradeQuote?.armyId === armyId &&
      goonkMobileState.armyUpgradeQuote?.units?.length === 0,
    army.id,
  )
  console.log(
    'PASS maximum paid upgrades',
    army.name,
    after.operation.completedSteps,
    quote.cost,
  )
  await page.locator('.army-upgrades-page').waitFor({ state: 'detached' })
  await page.screenshot({
    path: join(output, `${browserName}-${army.id}.png`),
  })
  await page.locator('.mobile-sheet [data-ui=close-sheet]:visible').click()
}

try {
  await enterTown()
  const armies = await page.evaluate(() => goonkMobileState.armies)
  assert.equal(armies.length, 2, 'Town and visiting hero')
  const [garrison, visitor] = armies
  await payAndVerify(garrison, 3, await checkQuote(garrison))
  await payAndVerify(visitor, 2, await checkQuote(visitor))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
