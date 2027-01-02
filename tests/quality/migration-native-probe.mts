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

export function nativeProbeLayout(
  source: string,
  target: string,
  candidate: string,
): string {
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
const NATIVE_DIGESTS = new Map([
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
  if (!lockedNativeTest(target) || !candidate.includes('required(')) {
    return source
  }

  if (
    createHash('sha256').update(source).digest('hex') !==
    NATIVE_DIGESTS.get(target)
  ) {
    return source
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
