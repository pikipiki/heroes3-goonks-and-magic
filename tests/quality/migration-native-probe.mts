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
