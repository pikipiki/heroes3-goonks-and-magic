import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chromium } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'
import { checkPurchasedMachineLevels } from './wog-machine-upgrades-cases.mjs'
import { selectHeroTab } from './native-ui-actions.mjs'

const castle = {
  faction: 'core:castle',
  animation: 'AVCCAST0.DEF',
  key: 'core:ballista',
  name: 'Ballista',
  cost: 2500,
  priceStep: 500,
  levelFourHealth: 400,
}
const scenarios = [
  { ...castle, enabled: true },
  {
    faction: 'core:rampart',
    animation: 'AVCRAMP0.DEF',
    key: 'core:firstAidTent',
    name: 'First Aid Tent',
    cost: 750,
    priceStep: 250,
    levelFourHealth: 225,
    enabled: true,
    portrait: true,
  },
  {
    faction: 'core:tower',
    animation: 'AVCTOWR0.DEF',
    key: 'core:ammoCart',
    name: 'Ammo Cart',
    cost: 1000,
    priceStep: 250,
    levelFourHealth: 130,
    enabled: true,
  },
  { ...castle, enabled: false },
]
const balanceScenarios = [
  { ...castle, damage: [4, 6] },
  { ...scenarios[1], battleHealth: 150 },
  { ...scenarios[2], battleHealth: 150 },
].map((machine) => ({
  ...machine,
  cost: 1000,
  balance: true,
  enabled: false,
}))

function fixture(machine) {
  return execFileSync('python3', [
    '-c',
    `import importlib.util, io, json, sys, zipfile
scenario = json.loads(sys.argv[1])
with zipfile.ZipFile('maps/000-Goonk.vmap') as source:
 entries = {name: source.read(name) for name in source.namelist()}
objects = [obj for obj in json.loads(entries['objects.json']) if obj['instanceName'] != 'trainingOgre']
for obj in objects:
 if obj['instanceName'] == 'goonkTown':
  obj['subtype'] = scenario['faction']
  obj['template']['animation'] = scenario['animation']
  obj['options']['buildings'] = {'allOf': ['core:villageHall', 'core:tavern', 'core:fort', 'core:dwellingLvl1', 'core:blacksmith']}
 if obj['instanceName'] == 'goonkHero':
  obj.update({'x': 8, 'y': 9})
  obj['options'].update({'type': 'core:edric', 'experience': 100000, 'army': [{'type': 'core:pikeman', 'amount': 20}, {'type': 'core:archer', 'amount': 10}]})
 if obj['instanceName'] == 'trainingGuard':
  obj.update({'x': 12, 'y': 9})
  obj['options']['amount'] = 1
entries['objects.json'] = json.dumps(objects).encode()
spec = importlib.util.spec_from_file_location('normalizer', 'scripts/normalize-map-instances.py')
normalizer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(normalizer)
entries = normalizer.normalize(entries)
output = io.BytesIO()
with zipfile.ZipFile(output, 'w', zipfile.ZIP_DEFLATED) as archive:
 for name, data in entries.items():
  archive.writestr(name, data)
sys.stdout.buffer.write(output.getvalue())`,
    JSON.stringify(machine),
  ])
}

async function startMatch({ page, machine, wait, command }) {
  await silenceTestAudio(page)
  await page.addInitScript(() =>
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
  )
  const origin = process.env.GOONK_TEST_ORIGIN ?? 'http://127.0.0.1:8777'
  await page.goto(origin + '/game.html?mobile=1')
  await wait(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
  )
  await page.evaluate(
    (bytes) =>
      Module.FS.writeFile(
        '/home/web_user/.local/share/vcmi/Maps/001-Goonks.vmap',
        new Uint8Array(bytes),
      ),
    [...fixture(machine)],
  )
  await command(20, 1)
  await wait(
    () => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady,
  )
  await command(21)
  await wait(() => goonkMobileState.selectedMap?.startsWith('000'))
  const choice = Number(machine.enabled)
  await command(109, 36, choice)
  await page.waitForFunction(
    (value) => goonkMobileState.wogOptions?.[36] === value,
    choice,
  )
  const balance = Number(machine.balance === true)
  await command(109, 34, balance)
  await page.waitForFunction(
    (value) => goonkMobileState.wogOptions?.[34] === value,
    balance,
  )
  await command(22)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  await command(5, 0)
  await wait(() => goonkMobileState.mode === 'town')
}

async function verifyHeroMachine({ page, stats, wait, command }) {
  await command(0)
  await wait(() => goonkMobileState.mode === 'map')
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  const machines = await page.evaluate(
    () => goonkMobileState.heroWindow.warMachines,
  )
  assert.equal(machines.length, 1)
  assert.equal(machines[0].level, 4)
  assert.deepEqual(machines[0].stats, stats)
  await selectHeroTab(page, 'war-machines')
  const card = page.locator('.hero-equipment-grid .hero-specialty')
  assert.match(await card.locator('h3').innerText(), /Level 4/)
  assert.equal(
    await card.locator('.ui-stat-grid dd').first().innerText(),
    String(stats.baseHealth),
  )
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
}

async function verifyBattleHealth({ page, machine, wait, command }) {
  await command(6)
  await wait(() => goonkMobileState.mapOverview?.view)
  await page.evaluate(() => Module._vcmiMobilePointer(433, 281, 4))
  await wait(() => goonkMobileState.hasPath)
  await command(2)
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await page.waitForFunction(
    (key) =>
      goonkMobileState.battleUnits?.some(
        (unit) => !unit.enemy && unit.key === key,
      ),
    machine.key,
  )
  const stack = await page.evaluate(
    (key) =>
      goonkMobileState.battleUnits.find(
        (unit) => !unit.enemy && unit.key === key,
      ),
    machine.key,
  )
  if (machine.damage) {
    assert.deepEqual([stack.damageMin, stack.damageMax], machine.damage)
  } else {
    assert.equal(
      stack.maximumHealth,
      machine.battleHealth ?? machine.levelFourHealth,
    )
  }
  console.log(
    'PASS native machine stats',
    machine.name,
    machine.damage ?? stack.maximumHealth,
  )
}

async function purchaseMachine(page, machine) {
  const { blacksmith, resources } = await page.evaluate(() => goonkMobileState)
  assert.equal(blacksmith.cost, machine.cost)
  assert.equal(blacksmith.canBuy, true)
  assert.equal(blacksmith.upgrade, undefined)
  const buy = page.getByRole('button', { name: /^(?:Buy|Acheter) /u })
  assert.match(await buy.innerText(), new RegExp(machine.name, 'i'))
  await buy.tap()
  await page.waitForFunction(
    (gold) =>
      goonkMobileState.mode === 'town' &&
      goonkMobileState.resources[6] === gold,
    resources[6] - machine.cost,
  )
}

async function verifyMachine(browser, machine) {
  const page = await browser.newPage({
    viewport: machine.portrait
      ? { width: 390, height: 844 }
      : { width: 844, height: 390 },
    hasTouch: true,
    serviceWorkers: 'block',
  })
  const errors = []
  const consoleErrors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error' && consoleErrors.length < 3) {
      consoleErrors.push(message.text().slice(0, 300))
    }
  })
  const wait = (predicate) =>
    page.waitForFunction(predicate, null, { timeout: 60000 })
  const command = (...args) =>
    page.evaluate(
      (values) => Module._vcmiMobileCommand(...values),
      [...args, ...Array(6 - args.length).fill(0)],
    )
  const openForge = async () => {
    await command(39, 16)
    await wait(() => goonkMobileState.dialogKind === 'blacksmith')
  }

  try {
    await startMatch({ page, machine, wait, command })
    await openForge()
    await purchaseMachine(page, machine)

    if (machine.balance) {
      await command(0)
      await wait(() => goonkMobileState.mode === 'map')
      await verifyBattleHealth({ page, machine, wait, command })
      assert.deepEqual(errors, [])
      return
    }

    if (!machine.enabled) {
      await openForge()
      const originalShop = await page.evaluate(
        () => goonkMobileState.blacksmith,
      )
      assert.equal(originalShop.alreadyOwned, true)
      assert.equal(originalShop.upgrade, undefined)
      assert.equal(originalShop.canBuy, false)
      assert.deepEqual(errors, [])
      console.log('PASS classic blacksmith with the option disabled')
      return
    }

    const stats = await checkPurchasedMachineLevels({
      page,
      wait,
      openForge,
      machine,
    })
    await verifyHeroMachine({ page, stats, wait, command })
    await verifyBattleHealth({ page, machine, wait, command })
    assert.deepEqual(errors, [])
  } catch (error) {
    const state = await page.evaluate(() => {
      const current = window.goonkMobileState
      return {
        mode: current?.mode,
        dialog: current?.dialogKind,
        forge: current?.blacksmith,
      }
    })
    console.error(machine.name, state, errors, consoleErrors)
    throw error
  } finally {
    await page.close()
  }
}

const browser = await chromium.launch({ headless: true })
try {
  const selected =
    process.env.CASES === 'balance' ? balanceScenarios : scenarios
  for (const machine of selected) await verifyMachine(browser, machine)
} finally {
  await browser.close()
}
