import { createHash } from 'node:crypto'

const PROBES = new Map([
  [
    'tests/era-source-clone-lifetime.test.mts',
    {
      inputs: 'selector',
      digest:
        'f5136f644d5e367d9759ea9c96d39db1883ee737a532e1500b036fe586858f9c',
    },
  ],
  [
    'tests/era-source-vampire-clone.test.mts',
    {
      inputs: 'root, dispatch',
      digest:
        '8a2162aad3bbfd42d2d1199c4ffa409667384eb7a8130a64bf6d1147ae6aa613',
    },
  ],
])
const WRITE = 'fs.writeFileSync(cpp,'
const TEST = '\ntest('
const PROBE = 'function nativeProbe('

const PRIMORDIAL_TEST = 'tests/era-primordial-source.test.mts'
const PRIMORDIAL_DIGEST =
  'ccda38dc19ff9a28ba588a9df8bb1b9a8a0b5d9f81dd62380f5d4f4ffdda7652'
const STAT_LOOP = 10

export function nativeProbeLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target === PRIMORDIAL_TEST && candidate.includes('checkStatBonuses(')) {
    if (
      createHash('sha256').update(source).digest('hex') !== PRIMORDIAL_DIGEST
    ) {
      return source
    }

    const lines = source.split('\n')
    const loop = lines.splice(STAT_LOOP, 1, 'checkStatBonuses(result);')

    return [...lines, 'function checkStatBonuses(result){', ...loop, '}'].join(
      '\n',
    )
  }

  const specification = PROBES.get(target)
  if (!specification || !candidate.includes(PROBE)) {
    return source
  }

  const write = source.indexOf(WRITE)
  const test = source.indexOf(TEST)
  if (test < 0 || write < test) {
    return source
  }

  const start = write + WRITE.length
  const finish = source.indexOf('`);', start) + 1
  const template = source.slice(start, finish)
  const digest = createHash('sha256').update(template).digest('hex')
  if (digest !== specification.digest) {
    return source
  }

  const call = 'nativeProbe(' + specification.inputs + ')'
  const helper = '\nfunction ' + call + ' { return ' + template + ' }\n'
  const imports = source.slice(0, test)
  const body = source.slice(test, start) + call + source.slice(finish)

  return imports + helper + body
}

const MOUNT_TEST = 'tests/game-mount.test.mts'
const HENCHMEN_TEST = 'tests/era-henchmen-contract.test.mts'
const CLOSED_TEST = 'tests/era-native-closed-dataset.test.mts'
const EYE_TEST = 'scripts/era-bridge/artifacts/eye278-contract.test.mts'
const COMMANDER_TEST = 'tests/era-commander-experience-native.test.mts'
const FACTION_LOOP = 13
const NATIVE_DIGESTS = new Map([
  [
    COMMANDER_TEST,
    'f1542946d0678e56eec4e66601d749e89cab90408f60e30994645e5687030b13',
  ],
  [
    CLOSED_TEST,
    'e823b38e34f6e5851a48eb16a40f71e732593f8310018b511053201b43878f48',
  ],
  [
    EYE_TEST,
    '87a4a8a2507ba2d1f91fc398f5cb9651e04934728750ff00fea9ac85b642c262',
  ],
  [
    MOUNT_TEST,
    '7c324213e6a03db924634d82b537c38aab477ea849d78314ecefd85984364a69',
  ],
  [
    HENCHMEN_TEST,
    'a5253fc11f20f6da5a1930e3205ee7296106d992c50bbe34203adaa137d17844',
  ],
])
const REQUIRED = "import {required} from '../src/browser/required-value.mts';\n"

export function lockedNativeTest(target: string): boolean {
  return NATIVE_DIGESTS.has(target)
}

export function nativeTestLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  const marker = target === EYE_TEST ? 'requireFixture(' : 'required('

  if (!lockedNativeTest(target) || !candidate.includes(marker)) {
    return source
  }

  if (
    createHash('sha256').update(source).digest('hex') !==
    NATIVE_DIGESTS.get(target)
  ) {
    return source
  }

  if (target === COMMANDER_TEST) {
    const fixture =
      "import {requireFixture} from './quality/node-fixture.mts';\n"
    const lines = source.split('\n')
    const loop = lines.splice(FACTION_LOOP, 1, 'checkFactions(p);')
    const body = loop
      .join('')
      .replace(
        "p.reports['faction-'+type]",
        "required(proof.reports['faction-'+type],'faction report')",
      )
    const main = lines
      .join('\n')
      .replace('const read=', REQUIRED + fixture + 'const read=')
      .replace(
        /const p=(read[(][^)]+[)])/u,
        "const p=requireFixture($1,'commanderExperience')",
      )
      .replace(
        /const rules=(read[(][^)]+[)])/u,
        "const rules=requireFixture($1,'mapCatalogue')",
      )

    return [main, 'function checkFactions(proof){', body, '}'].join('\n')
  }

  if (target === EYE_TEST) {
    const fixture =
      "import {requireFixture} from '../../../tests/quality/node-fixture.mts';\n"

    return (fixture + source).replace(
      /(JSON\.parse\(fs\.readFileSync\(new URL\([^)]+\)\)\))\.sha256/u,
      "requireFixture($1,'eyeSourcePins').sha256",
    )
  }

  if (target === CLOSED_TEST) {
    return closedLayout(source)
  }

  const guarded = source.replace(TEST, '\n' + REQUIRED + TEST)

  return target === MOUNT_TEST ? mountLayout(guarded) : henchmenLayout(guarded)
}

function henchmenLayout(source: string): string {
  const imported = source.replace(
    TEST,
    "\nimport {requireFixture} from './quality/node-fixture.mts';" + TEST,
  )
  const settings = imported
    .replace(
      /(JSON\.parse\(fs\.readFileSync\([^)]*\)\))/u,
      "requireFixture($1,'henchmenConfiguration')",
    )
    .replace(
      'contract.defaults[sourceName]',
      "required(contract.defaults[sourceName],'setting')",
    )
  const typed = settings.replace(
    "value==='TRUE'?true:value==='FALSE'?false:Number(value)",
    'settingValue(value)',
  )
  const helper =
    "function settingValue(value){if(value==='TRUE'){return true}if(value==='FALSE'){return false}return Number(value)}"

  return typed + '\n' + helper + '\n'
}

function mountLayout(source: string): string {
  const worker = source.replace(
    'callWorker(type,payload,callback)',
    'callWorker(...[type,payload,callback])',
  )
  const listing = worker.replace(
    '(await list(mount)).entries[ROOT+paths[2]]',
    "required((await list(mount)).entries[ROOT+paths[2]],'save path')",
  )
  const reads = listing
    .replace(
      'large.blob.text()',
      "required(required(large,'large asset').blob,'asset blob').text()",
    )
    .replace('small.fallback', "required(small,'small asset').fallback")
    .replace('save.fallback', "required(save,'save').fallback")

  return reads.replace(
    'requests.at(-1).type',
    "required(requests.at(-1),'last worker request').type",
  )
}

function closedLayout(source: string): string {
  const fixtures =
    "import {requireFixture} from './quality/node-fixture.mts';\n"
  const imported = source.replace(TEST, '\n' + REQUIRED + fixtures + TEST)
  const report = imported
    .replace(
      'path.resolve(process.env.TUM_NATIVE_CLOSED_REVIEW)',
      "path.resolve(required(process.env.TUM_NATIVE_CLOSED_REVIEW,'review root'))",
    )
    .replace(
      /const report=(read\([^)]+\))/u,
      "const report=requireFixture($1,'closedDataset')",
    )
    .replace(
      /const candidates=(read\([^)]+\))/u,
      "const candidates=requireFixture($1,'closedCandidates')",
    )
    .replace(
      /const profiles=(read\([^)]+\))/u,
      "const profiles=requireFixture($1,'closedProfiles')",
    )
  const resolver =
    "sourceId=>{const key=byEra.get(sourceId);const known=key===undefined?undefined:byNative.get(key);return requireFixture(known??candidates['eraCreature'+sourceId],'closedDefinition')}"
  const definitions = report.replace(
    /const definitionFor=[^;]+;/u,
    'const definitionFor=' + resolver + ';',
  )
  const profiles = definitions
    .replaceAll(
      /profiles\['(?:core:archangel|tum-era:redBonesDragon)'\]/gu,
      "required($&,'archer profile')",
    )
    .replace(
      "profiles['tum-era:eraCreature'+sourceId]",
      "required(profiles['tum-era:eraCreature'+sourceId],'creature profile')",
    )
    .replace(
      'skeletonProfile.experienceMultiplier',
      "required(skeletonProfile,'skeleton profile').experienceMultiplier",
    )
  const records = profiles
    .replace(
      'report.records.find(entry=>entry.eraId===sourceId)',
      "required(report.records.find(entry=>entry.eraId===sourceId),'candidate')",
    )
    .replace(
      'record.experienceFinalization.usesNativeLevel',
      "required(record.experienceFinalization,'experience').usesNativeLevel",
    )

  return splitDatasetChecks(records)
}

function splitDatasetChecks(records: string): string {
  const first = records.indexOf(
    " assert.equal(required(profiles['core:archangel']",
  )
  const next = records.indexOf(' assert.equal(definitionFor(318)')
  const start = records.indexOf(' for(const sourceId of report.candidateIds)')
  const stop = records.lastIndexOf('});')
  const main =
    records.slice(0, first) +
    'checkProfiles(profiles);\n' +
    records.slice(next, start) +
    'checkAssets(report,outputRoot);\n' +
    records.slice(stop)

  return [
    main,
    'function checkProfiles(profiles){',
    records.slice(first, next),
    '}',
    'function checkAssets(report,outputRoot){',
    records.slice(start, stop),
    '}',
  ].join('\n')
}
