import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  beginAdventure,
  closePanel,
  openLobby,
  openNativeJourney,
  selectScenario,
} from './native-journey.mjs'
import {
  openHeroSheet,
  selectHeroSection,
  selectTroop,
} from './native-hero-sheet.mjs'
import { verifyFixtureRanks } from './troop-rank-native-check.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8767'
const output = join(
  process.env.TROOP_EQUIPMENT_OUTPUT || '/tmp/goonk-troop-equipment-native',
  browserName,
)
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const mapName = '000 - Troop equipment fixture'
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
   next(unit for unit in hero['options']['army'] if unit['type'] == 'goonk:bobope')['type'] = 'goonk:bobopeExalted'
   data = json.dumps(objects).encode()
  target.writestr(name, data)
sys.stdout.buffer.write(out.getvalue())`,
  mapName,
])
const viewport = { width: 844, height: 390 }
const words = {
  en: {
    experience: 'Troop experience',
    enabled: 'On',
    more: 'More actions',
    items: 'Troop items',
    equipment: 'Troop equipment',
    troop: 'Troop',
    equip: 'Confirm equipment',
    stow: 'Return to backpack',
    remove: 'Confirm removal',
    back: '← Back to hero',
    split: 'Split',
    free: /^(?:Empty slot|#\d+\s*Empty)/u,
  },
  fr: {
    experience: 'Expérience des troupes',
    enabled: 'Oui',
    more: /^(?:Autres actions|Plus d’actions)$/u,
    items: 'Objets de troupe',
    equipment: 'Équipement des troupes',
    troop: 'Troupe',
    equip: 'Confirmer l’équipement',
    stow: 'Remettre dans le sac',
    remove: 'Confirmer le retrait',
    back: '← Retour au héros',
    split: 'Scinder',
    free: /^(?:Emplacement libre|#\d+\s*Libre)/u,
  },
}[language]

async function readEngineBuild() {
  const manifest = await fetch(`${origin}/engine-build.json`)
  assert(manifest.ok)
  const bytes = Buffer.from(await manifest.arrayBuffer())
  if (siteRoot)
    assert.deepEqual(bytes, await readFile(join(siteRoot, 'engine-build.json')))
  return JSON.parse(bytes.toString())
}

async function startWithTroopExperience(journey) {
  const { page, engine } = journey
  await openLobby(journey)
  await selectScenario(journey, mapName)
  await page.getByRole('button', { name: 'Options WoG' }).tap()
  await page
    .getByRole('radiogroup', { name: words.experience, exact: true })
    .getByRole('radio', { name: words.enabled, exact: true })
    .tap()
  await engine.until(
    ({ wogOptions }) => wogOptions?.[1] === 1,
    'The engine enables troop experience',
  )
  await beginAdventure(journey)
  await openHeroSheet(journey, language)
  await selectHeroSection(journey, language, 'army')
  const { troopEquipment } = await engine.until(
    ({ troopEquipment: equipment }) => equipment?.troops?.length > 0,
    'The engine lists the troop equipment',
  )
  return troopEquipment
}

const heroArmy = ({ engine }) => {
  const { armies, heroWindow } = engine.current()
  return armies.find((army) => army.id === heroWindow.id)
}

async function verifySplitControls(journey, { slot }) {
  const { page, engine } = journey
  const army = heroArmy(journey)
  const source = army.slots[slot]
  const destination = Array.from({ length: 7 }, (_unused, index) => index).find(
    (index) => !army.slots[index],
  )
  assert(source?.count > 2 && destination !== undefined)
  const editor = page.getByRole('spinbutton')
  const toggle = page.getByRole('checkbox', { name: words.split })
  assert.equal(await editor.count(), 0)
  await selectTroop(journey, source)
  await toggle.tap()
  await editor.waitFor()
  await toggle.tap()
  await editor.waitFor({ state: 'detached' })
  await toggle.tap()
  await editor.fill('2')
  await page
    .getByRole('button', { name: words.free })
    .filter({ hasText: `#${destination + 1}` })
    .tap()
  await engine.until(() => {
    const { slots } = heroArmy(journey)
    return (
      slots[slot]?.count === source.count - 2 &&
      slots[destination]?.count === 2 &&
      slots[destination].id === source.id
    )
  }, 'The engine splits the troop')
  await editor.waitFor({ state: 'detached' })
}

async function openEquipment({ page }, troop) {
  const panel = page.getByRole('dialog', { name: words.equipment })
  assert.equal(await panel.count(), 0)
  await page.getByRole('button', { name: words.more }).tap()
  await page.getByRole('menuitem', { name: words.items }).tap()
  await panel.waitFor()
  assert.equal(await panel.count(), 1)
  const selector = panel.getByRole('combobox', { name: words.troop })
  await selector.tap()
  await page.getByRole('option', { name: troop.name, exact: true }).tap()
  await expect(selector).toHaveText(troop.name)
  return panel
}

async function closeEquipment({ engine }, panel) {
  await panel.getByRole('button', { name: words.back }).tap()
  await panel.waitFor({ state: 'detached' })
  assert.equal(engine.current().mode, 'hero')
}

const attackOf = (equipment, troop) =>
  equipment.troops.find((unit) => unit.slot === troop.slot).attack
const otherAttacks = (equipment, troop) =>
  equipment.troops
    .filter((unit) => unit.slot !== troop.slot)
    .map((unit) => unit.attack)

async function equipAndRestore(journey, baseline, troop) {
  const { engine } = journey
  const banner = troop.inventory.find((item) =>
    /Attack|Attaque/i.test(item.name),
  )
  assert(banner, 'The attack banner is in the troop inventory')
  const wornItem = ({ troopEquipment }) =>
    troopEquipment.troops.find((unit) => unit.slot === troop.slot).equipped
  const fitting = await openEquipment(journey, troop)
  await fitting.getByRole('button', { name: banner.name }).tap()
  await fitting.getByRole('button', { name: words.equip }).tap()
  const { troopEquipment: equipped } = await engine.until(
    (state) => wornItem(state)?.id === banner.id,
    'The engine equips the banner',
  )
  assert(attackOf(equipped, troop) > troop.attack)
  assert.deepEqual(otherAttacks(equipped, troop), otherAttacks(baseline, troop))
  await closeEquipment(journey, fitting)

  const removal = await openEquipment(journey, troop)
  await removal.getByRole('button', { name: words.stow }).tap()
  await removal.getByRole('button', { name: words.remove }).tap()
  const { troopEquipment: restored } = await engine.until(
    (state) => !wornItem(state),
    'The engine returns the banner to the backpack',
  )
  assert.equal(attackOf(restored, troop), troop.attack)
  await closeEquipment(journey, removal)
  return {
    initial: troop.attack,
    equipped: attackOf(equipped, troop),
    restored: attackOf(restored, troop),
  }
}

await mkdir(output, { recursive: true })
const engineBuild = await readEngineBuild()
const journey = await openNativeJourney({
  origin,
  browserName,
  language,
  viewport,
  scenario: map,
  prepare: (page) =>
    page.addInitScript(() =>
      sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
    ),
})
try {
  const baseline = await startWithTroopExperience(journey)
  const troop = baseline.troops.find((unit) => unit.key === 'goonk:glouglou')
  assert(troop, 'The fixture starts with Bobope')
  const ranks = await verifyFixtureRanks({
    journey,
    language,
    troops: baseline.troops,
    output,
    viewport,
  })
  const attack = await equipAndRestore(journey, baseline, troop)
  await verifySplitControls(journey, troop)
  await closePanel(journey, 'map')
  assert.deepEqual(journey.errors, [])
  await writeFile(
    join(output, 'result.json'),
    JSON.stringify(
      {
        browserName,
        language,
        viewport,
        engine: engineBuild,
        ranks,
        attack,
        errors: journey.errors,
      },
      null,
      2,
    ),
  )
  console.log(`PASS troop equipment and ranks (${browserName}, ${language})`)
} catch (error) {
  await journey.page.screenshot({ path: join(output, 'failure.png') })
  throw error
} finally {
  await journey.close()
}
