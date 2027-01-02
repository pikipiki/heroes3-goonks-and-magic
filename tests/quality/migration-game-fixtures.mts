import { createHash } from 'node:crypto'

import {
  CLOSURE_TARGET,
  closureLayout,
  DWELLING_TARGET,
  dwellingLayout,
  PRIORITY_TARGET,
  priorityLayout,
} from './migration-wog-fixtures.mts'
import { TURN_PUSH_TEST, turnPushLayout } from './migration-worker-fixtures.mts'

const ZEUS_TARGET = 'tests/era-guardian-zeus-import.test.mts'
const ORIGINAL_DIGEST =
  '6da696423cdf0ed7917a226e5159e81879699a46f33d0f6cd2be24b11b7144e1'
const ABILITIES_START = 6
const ABILITIES_LINES = 6
const FIXTURE_IMPORT =
  "import {requireFixture} from './quality/node-fixture.mts';"
const REQUIRED_IMPORT =
  "import {required} from '../src/browser/required-value.mts';"
const FILE_SCHEMAS = new Map([
  ['content/config/guardian-zeus.candidate.json', 'zeusCreature'],
  ['content/config/era-bridge-runtime.candidate.json', 'zeusRuntime'],
  ['content/config/tower.candidate.json', 'zeusTower'],
  ['guardian-zeus-import-report.json', 'zeusReport'],
])

function zeusLayout(source: string, target: string, candidate: string): string {
  if (target !== ZEUS_TARGET || !candidate.includes('checkZeusTraits(')) {
    return source
  }

  if (createHash('sha256').update(source).digest('hex') !== ORIGINAL_DIGEST) {
    return source
  }

  const lines = source.split('\n')
  const checks = lines.splice(
    ABILITIES_START,
    ABILITIES_LINES,
    'checkZeusTraits(c);',
  )
  const helper = 'function checkZeusTraits(creature){'
  const traits = checks.map((line) => line.replaceAll(/\bc\./gu, 'creature.'))
  const body = [...lines, helper, ...traits, '}'].join('\n')
  let guarded = body
    .replace(
      'const project=',
      FIXTURE_IMPORT + REQUIRED_IMPORT + 'const project=',
    )
    .replace('=await import(', '=requireFixture(await import(')
    .replace(
      "crexpbon.mjs')));",
      "crexpbon.mjs')).href),'experienceCompiler');",
    )
    .replace(
      'tower.creatures[6].at',
      "required(tower.creatures[6],'tower tier').at",
    )
  for (const [file, schema] of FILE_SCHEMAS) {
    const read = "read('" + file + "')"
    guarded = guarded.replace(
      read,
      'requireFixture(' + read + ",'" + schema + "')",
    )
  }

  return guarded
}

const ADVENTURE_TARGET = 'tests/adventure-objects.test.mts'
const ADVENTURE_DIGEST =
  'e5e3bc56c6326fcd399970e9c4da9990dbded96cbecd5ff92c931358540047f8'
const POWER_LOOKUP = "medic.bonuses.find(b=>b.type==='SPECIFIC_SPELL_POWER')"
const POWER_GUARDS = [
  'const power=required(' + POWER_LOOKUP + ",'power');",
  "const target=required(power.limiters,'target');",
].join('')

const MITHRIL_TARGET = 'tests/mithril-resources.test.mts'
const MITHRIL_DIGEST =
  'f39e8eed8b031050228d25954956a48155dce3b8b92fa058b2bf916b4d86ae43'

function mithrilLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== MITHRIL_DIGEST) {
    return source
  }

  const imports = REQUIRED_IMPORT + FIXTURE_IMPORT

  return source
    .replace('const project=', imports + 'const project=')
    .replace('=await import(', '=requireFixture(await import(')
    .replace(
      "web/resources.mjs')));",
      "web/resources.mjs')).href),'resourceModule');",
    )
    .replaceAll('rows[7]', "required(rows[7],'eighth resource')")
}

const LEDGER_TARGET = 'tests/era-source-xp-ledger.test.mts'
const LEDGER_DIGEST =
  'e3762dabff5c04351c047c09fcad5fb4bd2f087a71a8c8b33322417bf42d92d2'

function ledgerLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== LEDGER_DIGEST) {
    return source
  }

  const lookup = "required(o.sourceRows.find(r=>r.line),'source row')"
  const duplicate =
    "const duplicate=required(rows.find(r=>r.line),'duplicate');"
  const proposal =
    'assert.throws(()=>proposeSourceXpMigration(p,{legacyRows:[...rows,'

  return source
    .replace(
      'const rows=[];',
      REQUIRED_IMPORT + FIXTURE_IMPORT + 'const rows=[];',
    )
    .replaceAll('o.sourceRows.find(r=>r.line)', lookup)
    .replace(
      lookup + '.values[10]',
      'requireFixture(' + lookup + ".values,'experienceRanks')[10]",
    )
    .replace(
      'catalog.find(r=>r.sourceId===206)',
      "required(catalog.find(r=>r.sourceId===206),'unicorn')",
    )
    .replace(
      proposal + 'rows.find(r=>r.line)',
      duplicate + proposal + 'duplicate',
    )
}

const ADMISSION_TARGET = 'tests/era-source-xp-admission.test.mts'
const ADMISSION_DIGEST =
  'c76ef703b9ae6c9374632dbbfa40c5728a18e8a41d1331267aa4fd9aa006ca8a'
const ADMISSION_READS = new Map([
  ["read('admission43.candidate.json')", 'admissionPolicy'],
  ["read('migration184.candidate.json')", 'migrationProposal'],
  ["read('profiles164165.patch-review.json')", 'profileChanges'],
  [
    'JSON.parse(before(proposal.profileReview.registryFile))',
    'experienceProfiles',
  ],
  ['parseJsonc(original.toString())', 'creatureAbilities'],
  ['parseJsonc(next.toString())', 'creatureAbilities'],
])

function admissionLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== ADMISSION_DIGEST) {
    return source
  }

  const imports = REQUIRED_IMPORT + FIXTURE_IMPORT
  let guarded = source.replace('const base =', imports + 'const base =')
  for (const [read, schema] of ADMISSION_READS) {
    guarded = guarded.replace(
      read,
      'requireFixture(' + read + ",'" + schema + "')",
    )
  }

  return guarded.replace(
    'b[key].abilities, a[key].abilities',
    "required(b[key],'migrated creature').abilities, required(a[key],'original creature').abilities",
  )
}

const BUILDING_TARGET = 'tests/town-building-layout.test.mts'
const BUILDING_DIGEST =
  '65771673d1e56238805204655348cf0cc5f45590ca8e71c15752e349c90d365b'
const BUILDING_READS = new Map([
  ['townBuildingArt[faction]', 'faction artwork'],
  ['bases.get(family)', 'base building'],
  ['base.find(x=>x.id===b.id)', 'original building'],
  ['b.labelHeight', 'caption height'],
  ['packed[i]', 'first building'],
  ['packed[j]', 'second building'],
  ['townBuildingNames.goonk.dwellingUp2Lvl2', 'dwelling name'],
  ['townBuildingNames.goonk', 'town names'],
])

function buildingLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== BUILDING_DIGEST) {
    return source
  }

  let guarded = source.replace(
    'function records',
    REQUIRED_IMPORT + 'function records',
  )
  for (const [lookup, label] of BUILDING_READS) {
    guarded = guarded.replace(lookup, `required($&, '${label}')`)
  }

  return guarded
}

const SOUND_SUITE = 'tests/era-bank-sound-assets.test.mts'
const SOUND_DIGEST =
  '3545a1d649f51932f3a4529442674a782dd2c5b0524ac4db8ca3b0b1b499482f'
const SOUND_GUARDS = [
  "import { requireFixture } from './quality/node-fixture.mts'",
  "import { required } from '../src/browser/required-value.mts'",
].join('\n')
const ERROR_CODE =
  "e=>{if(typeof e !== 'object' || e === null){throw new Error('Missing sound error')} if (!('code' in e)){throw new Error('Missing sound error code')} return e.code==="

function soundLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== SOUND_DIGEST) {
    return source
  }

  return (
    SOUND_GUARDS +
    '\n' +
    source
      .replace(
        '=await import(pathToFileURL(',
        '=requireFixture(await import(pathToFileURL(',
      )
      .replace(
        "bank-sounds.mts')));",
        "bank-sounds.mts')).href),'soundModule');",
      )
      .replace(
        'createEraBankSoundResolver(process.env.TUM_SOURCE_ROOT)',
        "createEraBankSoundResolver(required(process.env.TUM_SOURCE_ROOT, 'sound source'))",
      )
      .replaceAll('e=>e.code===', ERROR_CODE)
      .replaceAll(/'(INVALID_SOUND_\w+)'\)/gu, "'$1'})")
  )
}

const GAME_FIXTURES = new Set([
  SOUND_SUITE,
  CLOSURE_TARGET,
  BUILDING_TARGET,
  TURN_PUSH_TEST,
  DWELLING_TARGET,
  PRIORITY_TARGET,
  ADMISSION_TARGET,
  LEDGER_TARGET,
  ZEUS_TARGET,
  ADVENTURE_TARGET,
  MITHRIL_TARGET,
])

export function lockedGameFixture(target: string): boolean {
  return GAME_FIXTURES.has(target)
}

export function gameFixtureLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target === CLOSURE_TARGET && candidate.includes('checkDwellingHealth(')) {
    return closureLayout(source, REQUIRED_IMPORT + FIXTURE_IMPORT)
  }

  if (target === BUILDING_TARGET && candidate.includes('required(')) {
    return buildingLayout(source)
  }

  if (target === TURN_PUSH_TEST && candidate.includes('startTurnWorker(')) {
    return turnPushLayout(source)
  }

  if (target === PRIORITY_TARGET && candidate.includes('requireFixture(')) {
    return priorityLayout(source, REQUIRED_IMPORT + FIXTURE_IMPORT)
  }

  if (target === DWELLING_TARGET && candidate.includes('requireFixture(')) {
    return dwellingLayout(source, REQUIRED_IMPORT + FIXTURE_IMPORT)
  }

  if (target === ADMISSION_TARGET && candidate.includes('requireFixture(')) {
    return admissionLayout(source)
  }

  if (target === LEDGER_TARGET && candidate.includes('requireFixture(')) {
    return ledgerLayout(source)
  }

  if (target === SOUND_SUITE && candidate.includes('requireFixture(')) {
    return soundLayout(source)
  }

  if (target === MITHRIL_TARGET && candidate.includes('requireFixture(')) {
    return mithrilLayout(source)
  }

  if (target !== ADVENTURE_TARGET || !candidate.includes('requireFixture(')) {
    return zeusLayout(source, target, candidate)
  }

  if (createHash('sha256').update(source).digest('hex') !== ADVENTURE_DIGEST) {
    return source
  }

  const imports = REQUIRED_IMPORT + FIXTURE_IMPORT
  const checkPower = 'assert.equal(' + POWER_LOOKUP + '.limiters.creature'

  return source
    .replace(
      'const objects=JSON.parse',
      imports + 'const objects=requireFixture(JSON.parse',
    )
    .replace(
      "adventure-objects.json'));",
      "adventure-objects.json')),'adventureObjects');",
    )
    .replaceAll(
      'b.limiters.creature',
      "required(b.limiters,'bonus target').creature",
    )
    .replace(checkPower, POWER_GUARDS + 'assert.equal(target.creature')
}
