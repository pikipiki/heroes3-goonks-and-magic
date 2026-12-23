import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  chooseAction,
  openNativeJourney,
  openTown,
  startScenario,
} from './native-journey.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8993'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const output =
  process.env.ARMY_UPGRADE_OUTPUT || '/tmp/goonk-army-upgrade-native'
const command = (...parameters) =>
  page.evaluate(
    (values) => Module._vcmiMobileCommand(...values),
    [...parameters, ...Array(6 - parameters.length).fill(0)],
  )

const mapName = '000 - Preview focus'
const armyMap = execFileSync('python3', [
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

async function verifyPublishedEngine() {
  if (!siteRoot) return
  const manifest = await fetch(`${origin}/engine-build.json`)
  assert(manifest.ok)
  assert.deepEqual(
    Buffer.from(await manifest.arrayBuffer()),
    await readFile(join(siteRoot, 'engine-build.json')),
  )
}

const armyOf = ({ engine }, army) =>
  engine.current().armies.find((candidate) => candidate.id === army.id)

const armyRegion = ({ page }, { name }) =>
  page.getByRole('region', {
    name: name === 'Garnison' ? 'Garrison' : name,
    exact: true,
  })

async function openReview(journey, army) {
  await armyRegion(journey, army)
    .getByRole('button', { name: 'Upgrade all' })
    .tap()
  const review = journey.page.getByRole('dialog', { name: 'Upgrade all' })
  await review.getByRole('button', { name: 'Confirm upgrades' }).waitFor()
  const { armyUpgradeQuote } = await journey.engine.until(
    ({ armyUpgradeQuote: quote }) =>
      quote?.armyId === army.id && quote.units?.length > 0,
    `The engine prices the upgrades of ${army.name}`,
  )
  return { review, quote: armyUpgradeQuote }
}

async function rejectStaleConfirmation({ engine }, army, quote) {
  await command(121, army.id)
  await command(122, army.id, quote.hash + 1)
  await engine.until(
    ({ armyUpgradeQuote }) => armyUpgradeQuote?.status === 'changed',
    'The engine refuses a stale confirmation',
  )
}

async function checkQuote(journey, army) {
  const { engine } = journey
  const { resources } = engine.current()
  const before = { resources, army: armyOf(journey, army) }
  const { review, quote } = await openReview(journey, army)
  assert(
    quote.units.every((unit) => /Emperor/.test(unit.name)),
    JSON.stringify(quote),
  )
  let expected = 0
  for (const slot of before.army.slots.filter(Boolean))
    expected += (slot.name === 'Paingpaing' ? 152 - 70 : 152 - 98) * slot.count
  assert.equal(quote.cost[6], expected, 'Sum of every intermediate evolution')
  await review.getByText(String(expected), { exact: true }).waitFor()
  assert.deepEqual(engine.current().resources, resources, 'Quote is free')
  await review.getByRole('button', { name: 'Cancel' }).tap()
  await review.waitFor({ state: 'detached' })
  await rejectStaleConfirmation(journey, army, quote)
  assert.deepEqual(
    engine.current().resources,
    resources,
    'Cancel and stale confirmation spend nothing',
  )
  return { before, quote }
}

function assertPaidUpgrades({ before, quote, after }) {
  for (const [index, amount] of before.resources.entries())
    assert.equal(
      amount - after.resources[index],
      quote.cost[index] || 0,
      'Exact total resource ' + index,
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
}

async function payAndVerify(journey, army, expectedSteps) {
  const { engine } = journey
  const { before, quote } = await checkQuote(journey, army)
  const { review } = await openReview(journey, army)
  await review.getByRole('button', { name: 'Confirm upgrades' }).tap()
  const { armyUpgradeOperation } = await engine.until(
    ({ armyUpgradeOperation: operation }) =>
      operation?.armyId === army.id && operation.status === 'done',
    `The engine completes the upgrades of ${army.name}`,
  )
  assert.equal(armyUpgradeOperation.completedSteps, expectedSteps)
  const { resources } = await engine.until(
    ({ resources: amounts }) =>
      amounts[6] === before.resources[6] - quote.cost[6],
    'The published balance shows the payment',
  )
  const after = { resources, army: armyOf(journey, army) }
  assertPaidUpgrades({ before, quote, after })
  await review.waitFor({ state: 'detached' })
  for (const unit of quote.units)
    await armyRegion(journey, army)
      .getByRole('button', { name: `${unit.name}, ${unit.count} creatures` })
      .waitFor()
  await armyRegion(journey, army)
    .getByRole('button', { name: 'Upgrade all' })
    .tap()
  await engine.until(
    ({ armyUpgradeQuote: next }) =>
      next?.armyId === army.id && next.units?.length === 0,
    'No further upgrade is offered',
  )
  const finished = page.getByRole('dialog', { name: 'Upgrade all' })
  await finished
    .getByText('These creatures have no further available evolution.')
    .waitFor()
  await finished.getByRole('button', { name: 'Close' }).tap()
  await finished.waitFor({ state: 'detached' })
  await page.screenshot({
    path: join(output, `${browserName}-${army.id}.png`),
  })
  return { army: army.name, steps: expectedSteps, cost: quote.cost }
}

await mkdir(output, { recursive: true })
await verifyPublishedEngine()
const journey = await openNativeJourney({
  origin,
  browserName,
  viewport: { width: 430, height: 873 },
  scenario: armyMap,
})
const { page } = journey

try {
  await startScenario(journey, mapName)
  const { armies } = await openTown(journey, 'Towns')
  assert.equal(armies.length, 2, 'Town and visiting hero')
  const [garrison, visitor] = armies
  await chooseAction(journey, 'Armies')
  console.log('PASS', await payAndVerify(journey, garrison, 3))
  console.log('PASS', await payAndVerify(journey, visitor, 2))
  assert.deepEqual(journey.errors, [])
} finally {
  await journey.close()
}
