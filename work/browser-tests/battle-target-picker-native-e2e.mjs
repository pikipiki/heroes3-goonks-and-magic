import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  chooseAction,
  countDistinctFrames,
  openNativeJourney,
  separateRouteAndMove,
  startScenario,
  tapBesideHero,
} from './native-journey.mjs'
import { placeTroopDuringTactics } from './battle-tactics-native-interaction.mjs'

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
const browserName = process.env.BROWSER || 'chromium'
const language = browserName === 'webkit' ? 'fr' : 'en'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const viewport = browserName === 'webkit' ? landscape : portrait
const magicArrow = 15
const words = {
  en: {
    walk: 'Move',
    move: 'Move',
    view: 'Change battle view',
    vertical: 'Vertical view',
    classic: 'Classic view',
    zoom: 'Zoom in',
    strategy: 'Strategic battle view',
    inspect: 'Inspect',
    magic: 'Magic',
    targets: 'Targets',
    close: 'Close',
    choose: (cost) => `Choose target · ${cost} mana`,
    cast: ({ name, count }) => new RegExp(`^Cast · 1\\. ${name} × ${count} `),
  },
  fr: {
    walk: 'Marcher',
    move: 'Déplacer',
    view: 'Changer la vue du combat',
    vertical: 'Vue verticale',
    classic: 'Vue classique',
    zoom: 'Rapprocher',
    strategy: 'Vue stratégique du combat',
    inspect: 'Inspecter',
    magic: 'Magie',
    targets: 'Cibles',
    close: 'Fermer',
    choose: (cost) => `Choisir une cible · ${cost} mana`,
    cast: ({ name, count }) => new RegExp(`^Lancer · 1\\. ${name} × ${count} `),
  },
}[language]

async function openBattle(journey) {
  const { page, engine } = journey
  await startScenario(journey, scenario)
  await separateRouteAndMove(journey)
  await tapBesideHero(journey, { right: 4, down: 0 })
  await engine.until(({ hasPath }) => hasPath, 'The engine plans the path')
  await chooseAction(journey, words.walk)
  await placeTroopDuringTactics(journey, language)
  await page.setViewportSize(viewport)
}

function combatSnapshot({ engine }) {
  const { activeStack, battleUnits, heroMana, round } = engine.current()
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
}

async function verifyVerticalBattleView(journey) {
  const { page } = journey
  const before = combatSnapshot(journey)
  const toggle = page.getByRole('button', { name: words.view })
  const strategy = page.getByRole('region', { name: words.strategy })
  await page.setViewportSize(portrait)
  await expect(toggle).toHaveText(words.vertical)
  await strategy.waitFor()
  await toggle.tap()
  await expect(toggle).toHaveText(words.classic)
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await strategy.waitFor({ state: 'detached' })
  const frames = await countDistinctFrames(page.getByRole('main'), 3)
  assert(frames > 2, 'The vertical battle is drawn and animated')
  await page.setViewportSize(landscape)
  await expect(toggle).toHaveText(words.zoom)
  await page.setViewportSize(portrait)
  await expect(toggle).toHaveText(words.classic)
  await toggle.tap()
  await expect(toggle).toHaveText(words.vertical)
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await strategy.waitFor()
  await page.setViewportSize(viewport)
  assert.deepEqual(combatSnapshot(journey), before)
}

async function inspectOpponent(journey) {
  const { page, engine } = journey
  const before = combatSnapshot(journey)
  const opponent = engine.current().battleUnits.find(({ enemy }) => enemy)
  assert(opponent)
  await chooseAction(journey, words.inspect)
  await page
    .getByRole('button', { name: `${opponent.name} × ${opponent.count}` })
    .first()
    .tap()
  const { creatureUnit: details } = await engine.until(
    ({ mode, creatureUnit }) => mode === 'creature' && creatureUnit?.inCombat,
    'The engine describes the opponent',
  )
  for (const property of [
    'stackId',
    'count',
    'attack',
    'defense',
    'currentHealth',
  ]) {
    assert.equal(details[property], opponent[property], property)
  }
  await page.getByRole('button', { name: words.close, exact: true }).tap()
  await engine.until(
    ({ mode, canAct }) => mode === 'battle' && canAct,
    'The battle resumes',
  )
  assert.deepEqual(combatSnapshot(journey), before)
}

async function chooseMagicArrow(journey) {
  const { page, engine } = journey
  await chooseAction(journey, words.magic)
  const { spellbook } = await engine.untilMode('spellbook')
  const spell = spellbook.spells.find(
    ({ id: spellId }) => spellId === magicArrow,
  )
  assert(Number.isInteger(spell.cost) && spell.cost > 0)
  await page
    .getByRole('button', { name: `${spell.name} ${spell.cost} mana` })
    .tap()
  await page.getByRole('button', { name: words.choose(spell.cost) }).tap()
  await engine.until(
    ({ mode, spellTargeting }) => mode === 'battle' && spellTargeting,
    'The engine asks for a target',
  )
  await expect(
    page.getByRole('button', { name: words.move, exact: true }),
  ).toHaveCount(0)
  return spell
}

const firstSpellTarget = ({ battleCells, battleUnits }) =>
  battleCells
    .filter(({ spellTarget }) => spellTarget)
    .map((cell) =>
      battleUnits.find(
        (unit) => unit.enemy && unit.x === cell.x && unit.y === cell.y,
      ),
    )
    .find(Boolean)

async function castThroughTargetPicker(journey, { cost }) {
  const { page, engine } = journey
  await chooseAction(journey, words.targets)
  const target = firstSpellTarget(engine.current())
  assert(target, 'The engine offers an enemy target')
  const confirm = page.getByRole('button', { name: words.cast(target) })
  await expect(confirm).toBeEnabled()
  const { width, height } = await confirm.boundingBox()
  assert(width >= 44 && height >= 44)
  const { heroMana: beforeCast } = engine.current()
  assert(Number.isInteger(beforeCast) && beforeCast >= cost)
  await confirm.tap()
  const { heroMana: afterCast } = await engine.until(
    ({ mode, spellTargeting, heroMana }) =>
      mode === 'battle' && !spellTargeting && heroMana < beforeCast,
    'The engine acknowledges the spell',
  )
  await expect(confirm).toHaveCount(0)
  assert.equal(afterCast, beforeCast - cost)
}

const journey = await openNativeJourney({
  origin: process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8783',
  browserName,
  language,
  viewport: landscape,
  scenario: fixture,
})
try {
  await openBattle(journey)
  await verifyVerticalBattleView(journey)
  await inspectOpponent(journey)
  await castThroughTargetPicker(journey, await chooseMagicArrow(journey))
  assert.deepEqual(journey.errors, [])
  console.log(
    'PASS',
    browserName,
    'tactical placement, camera rotation, read-only inspection and native spell acknowledgement',
  )
} catch (error) {
  const { mode, selectedMap } = journey.engine.current() ?? {}
  console.error({ mode, selectedMap, errors: journey.errors })
  throw error
} finally {
  await journey.close()
}
