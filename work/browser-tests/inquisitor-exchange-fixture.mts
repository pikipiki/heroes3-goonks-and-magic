import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import type {
  NativeEngine,
  NativeSnapshot,
  RankCase,
  SnapshotCondition,
} from './inquisitor-exchange-fixture.types.mts'

export const INQUISITOR = 'third-upgrades:tumInquisitor'
export const SCENARIO = 'Inquisitor exchange qualification'
export const HERO = 'Christian'
export const PARTNER = 'Orrin'

const SCENARIO_PATH = 'Maps/003-Goonks-WoG.vmap'
const PROFILE_FILES = [
  'Mods/tum-era/content/config/era-bridge-experience.json',
  'Mods/goonk/Content/config/era-bridge-experience.json',
]
const PRODUCTION_RANK_TEN = 70000
const TEST_RANK_TEN = 100
const TEST_RANK_ELEVEN_EXTRA = 20
const NATIVE_RESPONSE_LIMIT = 120000

const RANKS: readonly RankCase[] = [
  { rank: 0, cap: 0, reduction: 0 },
  { rank: 7, cap: 60, reduction: 5 },
  { rank: 8, cap: 72, reduction: 10 },
  { rank: 9, cap: 86, reduction: 15 },
  { rank: 10, cap: 100, reduction: 20 },
]

const PROTECTION = z.number().min(0).max(100)
const reductionSchema = z.object({ melee: PROTECTION, ranged: PROTECTION })

export const stackSchema = z.object({
  key: z.string(),
  count: z.number().int().nonnegative(),
  experienceRank: z.number().int().min(0).max(10),
  experiencePerUnit: z.number().int().nonnegative(),
  physicalDamageReduction: reductionSchema.optional(),
})

const armySchema = z.object({ slots: z.array(stackSchema.nullable()) })

export const exchangeHeroSchema = z.object({
  name: z.string(),
  army: armySchema,
})

const battleLossSchema = z.object({ name: z.string(), count: z.number() })
const battleSideSchema = z.object({
  winner: z.boolean(),
  losses: z.array(battleLossSchema).optional(),
})
const battleResultSchema = z.object({
  won: z.boolean(),
  description: z.string(),
  sides: z.array(battleSideSchema),
})

export const nativeSnapshotSchema = z.object({
  mode: z.string(),
  dialogKind: z.string().optional(),
  battleResult: battleResultSchema.optional(),
  wogOptions: z.array(z.number()).optional(),
  hasPath: z.boolean().optional(),
  heroMoving: z.boolean().optional(),
  canAct: z.boolean().optional(),
  canEndTactics: z.boolean().optional(),
  round: z.number().optional(),
  exchangePartners: z.array(z.object({ name: z.string() })).optional(),
  armies: z.array(armySchema).optional(),
  heroExchange: z.object({ heroes: z.array(exchangeHeroSchema) }).optional(),
})

export const engineBuildSchema = z.object({
  sha256: z.string().regex(/^[0-9a-f]{64}$/u),
})

const manifestSchema = z.object({
  files: z.array(z.object({ path: z.string() })),
})
const progressionSchema = z.looseObject({
  fullRank10: z.number().int().positive(),
  rank11Extra: z.number().int().nonnegative(),
  battlePercent: z.number().int().min(1).max(100),
})
const profilesSchema = z.looseObject({
  creatures: z.record(z.string(), progressionSchema),
})

const MAP_SCRIPT = `
import copy, io, json, sys, zipfile

options = json.load(sys.stdin)
out = io.BytesIO()
with zipfile.ZipFile('maps/000-Goonk.vmap') as source, zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as target:
    for entry in source.namelist():
        contents = json.loads(source.read(entry))
        if entry == 'header.json':
            contents['name'] = options['name']
            contents['heroLevelLimit'] = 1
            contents['events'] = []
        if entry in ('english.json', 'french.json'):
            contents['mapName'] = options['name']
        if entry == 'objects.json':
            by_name = {obj['instanceName']: obj for obj in contents}
            training = by_name['goonkHero']
            training['options'] = {
                'owner': 'red',
                'type': 'core:christian',
                'experience': 0,
                'secondarySkills': {'core:wisdom': 'basic'},
                'army': [{'type': options['inquisitor'], 'amount': 200}],
                'artifacts': {},
            }
            partner = copy.deepcopy(training)
            partner.update(instanceName='exchangePartner', x=10, y=12)
            partner['options'].update(type='core:orrin',
                                      army=[{'type': 'core:pikeman', 'amount': 4}])
            contents = [by_name['goonkTown'], training, partner, by_name['enemyTown']]
            if options['training']:
                contents.append({
                    'type': 'core:monster', 'subtype': 'core:peasant',
                    'instanceName': 'trainingGuard', 'x': 10, 'y': 11, 'l': 0,
                    'template': {'animation': 'AVWpeas.def', 'mask': ['A'],
                                 'visitableFrom': ['+++', '+-+', '+++']},
                    'options': {'amount': 500, 'character': 'savage', 'neverFlees': True},
                })
        target.writestr(entry, json.dumps(contents))
sys.stdout.buffer.write(out.getvalue())
`

function buildMap(training: boolean): Buffer {
  const options = {
    name: SCENARIO,
    inquisitor: INQUISITOR,
    training,
  }

  return execFileSync('python3', ['-c', MAP_SCRIPT], {
    input: JSON.stringify(options),
  })
}

export function selectedCases(selection = '0,7,8,9,10'): readonly RankCase[] {
  const requested = new Set(selection.split(',').map(Number))
  const cases = RANKS.filter(({ rank }) => requested.has(rank))

  assert.equal(
    cases.length,
    requested.size,
    'Request only cases 0, 7, 8, 9 and 10',
  )

  return cases
}

export async function fetchJson(
  origin: string,
  pathname: string,
): Promise<unknown> {
  const response = await fetch(new URL(pathname, origin))

  assert(response.ok, `The assembled site serves ${pathname}`)

  const value: unknown = await response.json()

  return value
}

async function compressedProfile(asset: string, cap: number): Promise<Buffer> {
  const filename = `mod/${asset.slice('Mods/'.length)}`
  const content = await readFile(filename, 'utf8')
  const value: unknown = JSON.parse(content)
  const { creatures, ...header } = profilesSchema.parse(value)
  const inquisitor = creatures[INQUISITOR]

  assert(inquisitor, 'The fixture reads the published Inquisitor profile')
  assert.equal(inquisitor.fullRank10, PRODUCTION_RANK_TEN)

  creatures[INQUISITOR] = {
    ...inquisitor,
    fullRank10: TEST_RANK_TEN,
    rank11Extra: TEST_RANK_ELEVEN_EXTRA,
    battlePercent: cap,
  }
  const bytes = JSON.stringify({ ...header, creatures })

  return Buffer.from(bytes)
}

export async function fixtureAssets(
  origin: string,
  sample: RankCase,
): Promise<Record<string, Buffer>> {
  const training = sample.rank > 0
  const assets: Record<string, Buffer> = { [SCENARIO_PATH]: buildMap(training) }

  if (!training) {
    return assets
  }

  const { files } = manifestSchema.parse(
    await fetchJson(origin, '/asset-manifest.json'),
  )
  const paths = new Set(files.map(({ path }) => path))
  const profiles = PROFILE_FILES.filter((profile) => paths.has(profile))

  assert(
    profiles.length > 0,
    'The assembled catalogue has an ERA stack experience profile',
  )
  for (const profile of profiles) {
    assets[profile] = await compressedProfile(profile, sample.cap)
  }

  return assets
}

export function currentSnapshot(engine: NativeEngine): NativeSnapshot {
  const snapshot: unknown = engine.current()

  return nativeSnapshotSchema.parse(snapshot)
}

export async function waitForSnapshot(
  engine: NativeEngine,
  matches: SnapshotCondition,
  message: string,
  timeout = NATIVE_RESPONSE_LIMIT,
): Promise<NativeSnapshot> {
  function accepts(value: unknown): boolean {
    return matches(nativeSnapshotSchema.parse(value))
  }

  const value: unknown = await engine.until(accepts, message, timeout)

  return nativeSnapshotSchema.parse(value)
}
