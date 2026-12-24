import { createRandom } from '../../inputs.mjs'

const header = [0, 97, 115, 109, 1, 0, 0, 0]
const section = (kind, bytes) => [kind, bytes.length, ...bytes]

function signed(value) {
  const bytes = []
  let rest = value | 0
  for (;;) {
    const low = rest & 127
    rest >>= 7
    const done = (rest === 0 && !(low & 64)) || (rest === -1 && low & 64)
    bytes.push(done ? low : low | 128)
    if (done) return bytes
  }
}

function moduleFor(random) {
  const count = 1 + random.next(4)
  const imported = random.next(3)
  const values = Array.from({ length: count }, () =>
    random.pick([0, 1, 2, -1, 63, 64, 127, 128, -64, -65, 2147483647]),
  )
  const exported = values.flatMap((_value, index) => [
    1,
    97 + index,
    random.next(20) ? 0 : 3,
    index + imported,
  ])
  const bodies = values.flatMap((value) => {
    const end = random.next(3) ? [11] : [15, 11]
    const body = [0, 65, ...signed(value), ...end]
    return [body.length, ...body]
  })
  const bytes = [
    ...header,
    ...(random.next(2) ? section(0, [1, 120, 5, 6]) : []),
    ...section(7, [count, ...exported]),
    ...section(10, [count, ...bodies]),
  ]
  return { bytes, imported }
}

export default function* wasmConstantCases() {
  const random = createRandom(18)
  for (let index = 0; index < 60000; index++) {
    const { bytes, imported } = moduleFor(random)
    const damaged = random.next(3) === 0
    if (damaged)
      bytes[random.next(bytes.length)] = random.pick([0, 1, 11, 65, 128, 255])
    const kept = random.next(8)
      ? bytes
      : bytes.slice(0, random.next(bytes.length + 1))
    const input = random.next(2) ? Uint8Array.from(kept) : Buffer.from(kept)
    const name = random.pick(['a', 'a', 'b', 'c', 'd', 'e', ''])
    const skipped = random.next(10) ? imported : random.pick([undefined, 0, 9])
    yield [
      JSON.stringify([kept, name, skipped]),
      (module) => module.exportedI32Constant(input, name, skipped),
    ]
  }
}
