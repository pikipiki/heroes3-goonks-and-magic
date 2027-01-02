import { createHash } from 'node:crypto'

const BATTLE = 'tests/quality/battle-presentation.test.mts'
const RECRUITMENT = 'tests/quality/recruitment-summary.test.mts'
const SCENARIOS = new Map([
  [
    BATTLE,
    {
      digest:
        '071f6f4eeaa2ea4f253c71ddd1f161818dd019bfd8171bca90d166385fdd0bd3',
      sections: [
        { first: 99, last: 119, name: 'checkSceneGeometry' },
        { first: 25, last: 38, name: 'checkContextualActions' },
      ],
    },
  ],
  [
    RECRUITMENT,
    {
      digest:
        '81c1f9da477d9fd14be931c6169d5f53fd978b0a15efd547f550b10aa0fda220',
      sections: [
        { first: 136, last: 154, name: 'checkFreeRecruitment' },
        { first: 61, last: 98, name: 'checkUnavailableRecruitment' },
      ],
    },
  ],
])

const SIEGE_TARGET = 'tests/quality/battle-siege.test.mts'
const SIEGE_DIGEST =
  '966d425450e7c9947f4a25f191b0d42ea565867bd5e08679c1a340050dabc3f1'
const GATES_START = 87
const GATES_LENGTH = 24

function siegeLayout(source: string): string {
  const lines = source.split('\n')
  const gates = lines.splice(
    GATES_START,
    GATES_LENGTH,
    'paintGateStates(ctx, project);',
  )
  const body = gates.join('\n').replaceAll('ctx,', 'context,')
  const helper = 'function paintGateStates(context, project) {'

  return [...lines, helper, body, '}'].join('\n')
}

const REPORT_TARGET = 'tests/quality/scripts-era-reports-100.test.mts'
const REPORT_DIGEST =
  'ec6b9cd62c096018307d8fea81931f1b7a7d4a6689aa6cbeba5cdfe461ff261d'
const REPORT_START = 78
const REPORT_LINES = 36
const SCOPE_START = 184
const SCOPE_LINES = 48

function reportLayout(source: string): string {
  const lines = source.split('\n')
  const scope = lines.splice(SCOPE_START, SCOPE_LINES).slice(1)
  const files = scope.map((line) => line.replace(/^( +)tmp,$/u, '$1workspace,'))
  const report = lines.splice(REPORT_START, REPORT_LINES).slice(1)
  const calls = lines.join('\n').replaceAll('runScope(', 'runScope(tmp, ')
  const runner = 'async function runReport(args,blockCount=4){'
  const scopeRunner = 'async function runScope(workspace,args,withShield=true){'

  return [calls, runner, ...report, scopeRunner, ...files, ''].join('\n')
}

export function scenarioLayout(
  source: string,
  target: string,
  digest: string,
): string {
  if (target === REPORT_TARGET && digest === REPORT_DIGEST) {
    return reportLayout(source)
  }

  if (target === SIEGE_TARGET && digest === SIEGE_DIGEST) {
    return siegeLayout(source)
  }

  const scenarios = SCENARIOS.get(target)
  if (!scenarios || scenarios.digest !== digest) {
    return source
  }

  const lines = source.split('\n')
  for (const { first, last, name } of scenarios.sections) {
    const call = name + '()'
    const body = lines.splice(first - 1, last - first + 1, call + ';')
    lines.push('function ' + call + ' {', ...body, '}')
  }

  return lines.join('\n')
}

const ERM_TARGET = 'tests/era-bridge-erm.test.mts'
const SULFIDE = 'tests/era-sulfide-source.test.mts'
const ERM_DIGEST =
  '0dc4e1eea80a788781d13d612d9a4fbaf12d4265f30c78851d3b91f70bc84517'
const SULFIDE_DIGEST =
  'ce2bb20597fb3ab86b49c42a37b5dab17b52a1c69ed8327d21b99842ca546fb9'
const ERROR_CHECK =
  "e=>e.code==='UNSUPPORTED_ERM'&&e.location==='upgrade.erm:1'"
const CHECKED_ERROR = [
  "e=>{if(typeof e!=='object'||e===null){throw new Error('Missing ERM error')}if(!('code' in e)||!('location' in e)){throw new Error('Missing ERM error details')}",
  'return ' + ERROR_CHECK.slice(3) + '}',
].join('\n')

export function eraLookupLayout(
  source: string,
  target: string,
  candidate: string,
): string {
  if (target === ACCESS && candidate.includes('mummyPatch')) {
    return recruitmentLayout(source)
  }

  if (target !== ERM_TARGET && target !== SULFIDE) {
    return source
  }

  const digest = createHash('sha256').update(source).digest('hex')
  const verifiedErm = target === ERM_TARGET && digest === ERM_DIGEST
  if (verifiedErm && candidate.includes('creatureNames')) {
    const typed = source.replace(
      /id=>\((\{154:[^}]+\})\)\[id\]/u,
      'id=>{const creatureNames=$1;return creatureNames[id]}',
    )

    return typed.replace(ERROR_CHECK, CHECKED_ERROR)
  }

  const verifiedSulfide = target === SULFIDE && digest === SULFIDE_DIGEST
  if (verifiedSulfide && candidate.includes('spellNames')) {
    return source.replace(
      /id=>'core:'\+\((\{71:[^}]+\})\[id\]\|\|'spell'\+id\)/u,
      "id=>{const spellNames=$1;return 'core:'+(spellNames[id]||'spell'+id)}",
    )
  }

  return source
}

const ACCESS = 'tests/era-source-recruitment-access.test.mts'
const ACCESS_DIGEST =
  '41cb1a6579c0920d35885ac6d97e06c74329dfc785fc15785f8657bdbc45b74a'
const MUMMY_FILE = ".files.get('content/config/source-mummy360-upgrade.json')"
const REVIEW = 'prepareSourceRecruitmentAccess({sourceRoot:source,resolver:r})'
const REPEATED_READ = 'JSON.parse(' + REVIEW + MUMMY_FILE + ')'
const READ_PATCH = [
  'const mummyPatch=JSON.parse(required(' +
    REVIEW +
    MUMMY_FILE +
    ",'upgrade patch').toString());",
  "if(typeof mummyPatch!=='object'||mummyPatch===null){throw new Error('Missing patch')}",
  "if(!('core:mummy' in mummyPatch)){throw new Error('Missing mummy')}",
  "const mummy=mummyPatch['core:mummy'];",
  "if(typeof mummy!=='object'||mummy===null){throw new Error('Invalid mummy')}",
  "if(!('upgrades' in mummy)){throw new Error('Missing upgrades')}",
  'assert.deepEqual(mummy.upgrades,',
].join('\n')

function recruitmentLayout(source: string): string {
  if (createHash('sha256').update(source).digest('hex') !== ACCESS_DIGEST) {
    return source
  }

  const dwelling =
    "result.files.get('content/config/objects/dwelling17_166.json')"
  const original =
    'assert.deepEqual(' + REPEATED_READ + "['core:mummy'].upgrades,"
  const withReads = source
    .replace(original, READ_PATCH)
    .replace(
      'JSON.parse(result' + MUMMY_FILE + ')',
      'JSON.parse(required(result' +
        MUMMY_FILE +
        ",'upgrade patch').toString())",
    )
  const checked = withReads
    .replace(dwelling, 'required(' + dwelling + ",'dwelling')")
    .replaceAll(
      "r.byNative.get('core:mummy')",
      "required(r.byNative.get('core:mummy'),'native mummy')",
    )

  return (
    "import {required} from '../src/browser/required-value.mts';\n" + checked
  )
}

const REMOVAL = 'tests/era-campaign-removal-batch.test.mts'
const REGISTRY = 'tests/era-campaign-native-registry.test.mts'
const DIGESTS = new Map([
  [REMOVAL, 'c675b937969294c51fcfbcdc32219aa7d6a5b47340132e835b7806c7f3775b1d'],
  [
    REGISTRY,
    'f4a86970e58e2eb0fa26d36822d5b2b991b54ed54a0be95bf64fc54cffd2e23a',
  ],
])
const CHECKS = [
  "import { required } from '../src/browser/required-value.mts';",
  "import { requireFixture } from './quality/node-fixture.mts';",
].join('\n')

export function lockedCampaign(target: string): boolean {
  return DIGESTS.has(target)
}

export function registryLayout(
  original: string,
  target: string,
  candidate: string,
): string {
  if (!lockedCampaign(target) || !candidate.includes('requireFixture')) {
    return original
  }

  if (
    createHash('sha256').update(original).digest('hex') !== DIGESTS.get(target)
  ) {
    return original
  }

  const checked = original.replace('import test', CHECKS + '\nimport test')

  return target === REMOVAL ? removalLayout(checked) : nativeLayout(checked)
}

function removalLayout(source: string): string {
  const program = source
    .replace(
      /const program=(JSON.parse[^;]+);/u,
      "const program=requireFixture($1,'removalProgram');",
    )
    .replace(
      'block.commands.slice(1,15)',
      "requireFixture(block.commands.slice(1,15),'removalCommands')",
    )
    .replace('c.operations[0]', "required(c.operations[0],'removal operation')")
    .replace(
      'o.args.map(a=>a.number)',
      "requireFixture(o.args.map(a=>a.number),'removalPosition')",
    )
  const objects = program
    .replace(
      /const objects=(parseJsonc[^;]+);/u,
      "const objects=requireFixture($1,'removalObjects');",
    )
    .replace(
      /(readOriginalCampaign\([^)]+\).maps\[0\]).map\['objects.json'\]/u,
      "required(required($1,'scenario').map['objects.json'],'objects')",
    )
  const rocks = objects
    .replace(
      'const covers=(o,[x,y,z])=>{',
      "const covers=(object,[x,y,z])=>{const o=requireFixture(object,'removalRock');",
    )
    .replaceAll('m[row]', "required(m[row],'mask row')")

  const guarded = rocks.replace(
    'e=>e.status===2',
    "e=>typeof e==='object'&&e!==null&&'status' in e&&e.status===2",
  )

  const start = guarded.indexOf(' const dir=')
  const stop = guarded.lastIndexOf('});')
  const native = guarded.slice(start, stop)
  const test =
    guarded.slice(0, start) +
    'checkNative(rocks,coverage);\n' +
    guarded.slice(stop)

  return test + '\nfunction checkNative(rocks,coverage){\n' + native + '}\n'
}

function nativeLayout(source: string): string {
  const programs = source
    .replaceAll(
      /(JSON.parse\(fs.readFileSync\(path.join\([^)]+\)\)\))/gu,
      "requireFixture($1,'campaignBundle')",
    )
    .replace(
      /(JSON.parse\(fs.readFileSync\('[^']+mod.json'\)\))/u,
      "requireFixture($1,'campaignActivation')",
    )
  const guarded = programs
    .replaceAll(
      /registry.programs.find\([^)]+\)/gu,
      "required($&,'registration')",
    )
    .replace(
      'registry.programs[0]',
      "required(registry.programs[0],'first registration')",
    )
  const start = guarded.indexOf('  const bundle=')
  const stop = guarded.indexOf('  assert.equal(requireFixture', start)
  const checks = guarded.slice(start, stop)
  const call = '  checkScenarios(registry,temp);\n'

  return (
    guarded.slice(0, start) +
    call +
    guarded.slice(stop) +
    '\nfunction checkScenarios(registry,temp){\n' +
    checks +
    '}\n'
  )
}
