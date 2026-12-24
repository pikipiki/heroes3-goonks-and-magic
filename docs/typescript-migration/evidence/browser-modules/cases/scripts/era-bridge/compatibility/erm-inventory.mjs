import { createRandom } from '../../../../inputs.mjs'
import { attempt } from '../attempt.mjs'

const fragments = [
  '!?FU(Start);',
  '!?FU(Start);',
  '!?OB63/56&1000;',
  '!$OB63/56;',
  '!#VRv1:S2;',
  '!!VRv1:S1;',
  '!!FU(Other):P1/2;',
  '!!FU(Start):P;',
  '!!UN:C123/4/5;',
  '!!SN:E1/2;',
  '!!SN:K3;',
  '!!IF:M^text; with\n!!FU(Fake):P; inside^;',
  '!!IF:M^!!UN:C1^;',
  '!!IF:M^open;',
  '!!1:X;',
  '!!;',
  '!!A',
  '!?',
  '!',
  '!%UN:C1;',
  'comment !!VRv9:S1;',
  '; note',
  '\u00e9t\u00e9 ^',
  '\uFEFF',
  '\n',
  '\n',
  '\n',
  '\r\n',
  '\t',
  ' ',
  '',
]
const statuses = ['partial', 'implemented-unverified', 'validated', 'done']

function drawProgram({ next, pick }) {
  const parts = Array.from({ length: next(14) }, () => pick(fragments))
  const bytes = Buffer.from(parts.join(pick(['', '\n', '\n'])))
  if (next(3)) return bytes.toString()
  if (bytes.length && next(2)) bytes[next(bytes.length)] = 128 + next(128)
  const mark = Buffer.from([0xef, 0xbb, 0xbf])
  return next(2) ? bytes : Buffer.concat([mark, bytes])
}

const pickName = ({ next, pick }) =>
  Array.from({ length: next(3) }, () => pick(['one', 'two', 'gone']))

function drawBinding(random, events) {
  const { next, pick } = random
  const { source } = pick(events)
  return {
    id: `part-${next(9)}`,
    file: next(20) ? source.file : 'other.erm',
    line: next(20) ? source.line : 900,
    codeSha256: next(20) ? source.codeSha256 : 'stale',
    status: next(20) ? statuses[next(3)] : pick([...statuses, undefined]),
    scope: next(20) ? 'whole' : '',
    implementation: next(12) ? ['one', ...pickName(random)] : pick([[], null]),
    ...(next(3) ? { evidence: ['two', ...pickName(random)] } : {}),
    ...(next(3) ? { wholeEventReviewed: true } : {}),
  }
}

function resolveFile(name) {
  if (name === 'gone') throw new Error('Missing file')
  return { path: name }
}

function* bindingCases({ next }) {
  const source =
    '!!VRv1:S1;\n!?FU(One);\n!!UN:C1;\n!?FU(One);\n!!UN:C1;\n!$OB3;'
  for (let index = 0; index < 8_000; index++) {
    const amount = next(4)
    yield [
      `bindings ${index} ${amount}`,
      (module) => {
        const { events } = module.inventoryErm(source, 'one.erm')
        const random = createRandom(1000 + index)
        const bindings = Array.from({ length: amount }, () =>
          drawBinding(random, events),
        )
        const before = JSON.stringify([events, bindings])
        const rows = attempt(() =>
          module.bindEvents(events, bindings, (...given) => {
            const [name] = given
            return { ...resolveFile(name), given: given.length }
          }),
        )
        return [
          rows,
          JSON.stringify(rows),
          before === JSON.stringify([events, bindings]),
        ]
      },
    ]
  }
}

export default function* ermInventoryCases() {
  const random = createRandom(89)
  for (const value of ['', 'text', 'été', Buffer.from([0, 255, 128])])
    yield [`digest ${value.length}`, (module) => module.sha256(value)]
  for (let index = 0; index < 12_000; index++) {
    const program = drawProgram(random)
    const shown = Buffer.isBuffer(program) ? program.toString('hex') : program
    yield [
      JSON.stringify(shown),
      (module) => {
        const result = attempt(() => module.inventoryErm(program, 'cave.erm'))
        return [result, JSON.stringify(result)]
      },
    ]
  }
  yield* bindingCases(random)
}
