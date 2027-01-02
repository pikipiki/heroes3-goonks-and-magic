import { createHash } from 'node:crypto'

export const DWELLING_TARGET = 'tests/era-bridge-legacy-wog-dwellings.test.mts'
const DWELLING_DIGEST =
  '6ea0208cd3a3e9d82d3bda9cd154217986dc2895278877fe6a26b4564016008f'
const DWELLING_READS = new Map([
  [
    "await import(typeof moduleFile==='string'?pathToFileURL(moduleFile):moduleFile)",
    "requireFixture(await import((typeof moduleFile==='string'?pathToFileURL(moduleFile):moduleFile).href),'dwellingModule')",
  ],
  [
    "await import(pathToFileURL(path.join(project,'scripts/era-bridge/objects/production-resolvers.mjs')))",
    "requireFixture(await import(pathToFileURL(path.join(project,'scripts/era-bridge/objects/production-resolvers.mjs')).href),'dwellingResolvers')",
  ],
  [
    "await import(new URL('./importer.mjs',moduleUrl))",
    "requireFixture(await import(new URL('./importer.mjs',moduleUrl).href),'dwellingImporter')",
  ],
  [
    "readJsonc(path.join(nativeRoot,'content/config/level8Dwellings.json'))",
    "requireFixture($&,'dwellingTypes')",
  ],
  [
    "readJsonc(path.join(project,'work/vcmi-wasm/config/objects/dwellings.json'))",
    "requireFixture($&,'dwellingBase')",
  ],
  [
    'JSON.parse(result.files.get(c.config))',
    "requireFixture(JSON.parse(required(result.files.get(c.config),'dwelling config')),'dwellingTypes')",
  ],
])

export function dwellingLayout(source: string, imports: string): string {
  if (createHash('sha256').update(source).digest('hex') !== DWELLING_DIGEST) {
    return source
  }

  let guarded = source.replace(
    'const moduleFile=',
    imports + 'const moduleFile=',
  )
  for (const [read, guard] of DWELLING_READS) {
    guarded = guarded.replace(read, guard)
  }

  const narrowed = guarded.replaceAll(
    'e=>e.code===',
    "e=>typeof e==='object'&&e!==null&&'code' in e&&e.code===",
  )
  const start = narrowed.indexOf('assert.deepEqual(result.diagnostics')
  const finish = narrowed.indexOf('const moduleUrl=')
  const checks = narrowed.slice(start, finish)
  const main =
    narrowed.slice(0, start) +
    'checkDwellingReview(result);' +
    narrowed.slice(finish)

  return [main, 'function checkDwellingReview(result){', checks, '}'].join('\n')
}

export const PRIORITY_TARGET = 'tests/wog-priority-port.test.mts'
const PRIORITY_DIGEST =
  '0f97b3909bd180b5122af45c7431bc8d6912b3bd84043ed91bf052b9ad4b84c9'
const PRIORITY_SCHEMAS = new Map([
  ["read('reviewed-artifacts')", 'priorityArtifacts'],
  ["read('era-bridge-runtime')", 'dailyConversions'],
  ["read('native-artifacts')", 'installedArtifacts'],
  ["read('reviewed-crystal-chain')", 'reviewedCrystals'],
  ["read('complete-crystal-chain')", 'completedCrystals'],
  ["read('source-necromancy-skill')", 'necromancyRanks'],
  ["read('source-necromancy-cloak')", 'necromancyCloak'],
  ["JSON.parse(fs.readFileSync('mod/tum-era/mod.json'))", 'registeredObjects'],
  ["read('objects/bank'+id)", 'priorityBank'],
])

export function priorityLayout(source: string, imports: string): string {
  if (createHash('sha256').update(source).digest('hex') !== PRIORITY_DIGEST) {
    return source
  }

  let guarded = source.replace('const root=', imports + 'const root=')
  for (const [read, schema] of PRIORITY_SCHEMAS) {
    guarded = guarded.replace(
      read,
      'requireFixture(' + read + ",'" + schema + "')",
    )
  }

  const opening =
    "Object.values(a['artifact'+id].bonuses).find(b=>b.type==='ERA_FIXED_POWER_OPENING_SPELL')"
  const checked = opening.replace(
    "a['artifact'+id]",
    "required(a['artifact'+id],'opening artifact')",
  )
  const bank =
    "Object.values(requireFixture(read('objects/bank'+id),'priorityBank')['core:creatureBank'].types)[0]"

  return guarded
    .replace(opening, 'required(' + checked + ",'opening spell')")
    .replace(bank, 'required(' + bank + ",'bank')")
}

export const CLOSURE_TARGET = 'tests/era-dwelling-closure.test.mts'
const CLOSURE_DIGEST =
  '830c6e6d50c871f3447576991cffc3c5f5b194cac68deb7a07f44590406ceafa'
const HEALTH_LINE = 43
const FIELDS_LINE = 19
const CLOSURE_IMPORT =
  "import {closureActor,readClosureFile,dwellingFields} from './quality/node-dwelling-readers.mts';"
const CLOSURE_FILES = new Map([
  ['dwelling-closure-review.json', 'dwellingClosure'],
  ['content/config/source-dwelling-actors.candidate.json', 'dwellingActors'],
  ['content/config/source-dwelling-spells.candidate.json', 'dwellingSpells'],
])
const CLOSURE_READS = new Map([
  ['definition.abilities.sourceFear', "requireFixture($&,'dwellingFear')"],
  [
    'definition.abilities.sourceFixedEnchantmentDuration',
    "requireFixture($&,'dwellingDuration')",
  ],
  ['service.pending[0]', "required($&,'pending obligation')"],
  [
    'service.runtime.dailyResources',
    "requireFixture(service.runtime,'dwellingRuntime').dailyResources",
  ],
  [
    'service.runtime.rebirth',
    "requireFixture(service.runtime,'dwellingRuntime').rebirth",
  ],
  ["defs['eraCreature'+id]", "requireFixture($&,'dwellingExperience')"],
  ['active[0]', "required($&,'active rank')"],
  [
    'review.actors.find(a=>a.sourceId===305)',
    'closureActor(review.actors,305)',
  ],
  [
    'review.actors.find(a=>a.sourceId===325)',
    'closureActor(review.actors,325)',
  ],
])

export function closureLayout(source: string, imports: string): string {
  if (createHash('sha256').update(source).digest('hex') !== CLOSURE_DIGEST) {
    return source
  }

  const lines = source.split('\n')
  lines[FIELDS_LINE] = 'const fields=dwellingFields;'
  const checks = lines.splice(HEALTH_LINE, 1, 'checkDwellingHealth(defs);')
  let guarded = [
    ...lines,
    'function checkDwellingHealth(defs){',
    ...checks,
    '}',
  ]
    .join('\n')
    .replace('const project=', imports + CLOSURE_IMPORT + 'const project=')
  for (const [file, schema] of CLOSURE_FILES) {
    const lookup =
      "JSON.parse(fs.readFileSync(path.join(output,'" + file + "')))"
    guarded = guarded.replace(
      lookup,
      "readClosureFile(output,'" + schema + "')",
    )
  }

  for (const [lookup, replacement] of CLOSURE_READS) {
    guarded = guarded.replaceAll(lookup, replacement)
  }

  return guarded
}

const KARMIC_FILE = 'work/browser-tests/wog-four-lots-karmic.mts'
const KARMIC_SOURCE =
  '086be2815a114a8fef7346011483d67b0a59b44c1f4a046314930e1670af1b4d'
const KARMIC_READS = new Map([
  ['heroOpened', "goonkMobileState.mode === 'hero'"],
  ['mapTurnReady', "goonkMobileState.mode === 'map' && goonkMobileState.turn"],
  ['battleOpened', "goonkMobileState.mode === 'battle'"],
  ['heroExperience', 'goonkMobileState.heroWindow.experience'],
])

export function karmicReadLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target !== KARMIC_FILE || !candidate.includes('heroOpened')) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  if (digest !== KARMIC_SOURCE) {
    return source
  }

  const declarations = []
  let layout = source
  for (const [name, expression] of KARMIC_READS) {
    const callback = '() => ' + expression
    const standalone = callback + ')'
    const argument = callback + ','

    layout = layout.replaceAll(standalone, name + ')')
    layout = layout.replaceAll(argument, name + ',')
    declarations.push('const ' + name + ' = ' + callback)
  }

  const entry = 'export async function verifyKarmicBattle'

  return layout.replace(entry, declarations.join('\n') + '\n' + entry)
}
