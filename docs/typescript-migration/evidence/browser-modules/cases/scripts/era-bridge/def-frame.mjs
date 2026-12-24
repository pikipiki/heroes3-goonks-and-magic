import { createRandom } from '../../../inputs.mjs'
import { attempt } from './attempt.mjs'

const reserved = [
  [0, 255, 255],
  [255, 150, 255],
  [255, 100, 255],
  [255, 50, 255],
  [255, 0, 255],
  [255, 255, 0],
  [180, 0, 255],
  [0, 255, 0],
]
const word = (value) => {
  const bytes = Buffer.alloc(4)
  bytes.writeInt32LE(value | 0)
  return bytes
}
const half = (value) => Buffer.from([value & 255, (value >> 8) & 255])

function drawPalette({ next }) {
  const palette = Buffer.from(Array.from({ length: 768 }, () => next(256)))
  for (const [index, color] of reserved.entries())
    if (next(5))
      palette.set(
        color.map((part) => Math.min(255, part + next(10))),
        index * 3,
      )
  return palette
}

function drawRun({ next }, format, room) {
  const count = 1 + next(room)
  const plain = next(2)
  const code = format === 1 ? 255 : 7
  const color = next(format === 1 ? 255 : 7)
  const head = plain ? code : color
  const colors = Array.from({ length: count }, () => next(20))
  const start = format === 1 ? [head, count - 1] : [(head << 5) | (count - 1)]
  return { count, bytes: [...start, ...(plain ? colors : [])] }
}

function drawRow(random, format, width) {
  const bytes = []
  let done = 0
  while (done < width) {
    const limit = format === 3 ? 32 - (done % 32) : 32
    const run = drawRun(random, format, Math.min(limit, width - done))
    bytes.push(...run.bytes)
    done += run.count
  }
  if (!random.next(200) && bytes.length) bytes[0] |= 31
  return Buffer.from(bytes)
}

function drawPixels(random, format, width, height) {
  if (format === 0)
    return Buffer.from(
      Array.from({ length: width * height }, () => random.next(30)),
    )
  const rows = Array.from({ length: height }, () =>
    drawRow(random, format, width),
  )
  if (format === 2) return Buffer.concat([half(2), ...rows])
  const chunks = format === 3 ? Math.ceil(width / 32) : 1
  if (chunks > 1) return Buffer.concat([half(4), half(4), ...rows])
  const unit = format === 1 ? 4 : 2
  let place = height * unit
  const table = rows.map((row) => {
    const entry = format === 1 ? word(place) : half(place)
    place += row.length
    return entry
  })
  return Buffer.concat([...table, ...rows])
}

function drawFrame(random, legacy) {
  const { next, pick } = random
  const format = next(80) ? next(4) : 4
  const width = next(20) ? 1 + next(20) : 33 + next(8)
  const height = 1 + next(8)
  const left = legacy ? next(9) - 4 : next(4)
  const top = legacy ? next(9) - 4 : next(4)
  const full = [width + left + next(3), height + top + next(3)]
  if (!next(60)) full[next(2)] = pick([0, 1, 5000])
  const header = [99, format, ...full, width, height, left, top].map(word)
  return Buffer.concat([...header, drawPixels(random, format, width, height)])
}

function drawFile(random, eraId, legacy, given) {
  const { next, pick } = random
  const groups = given?.length ?? 1 + next(2)
  const counts = given ?? Array.from({ length: groups }, () => 1 + next(3))
  const total = counts.reduce((sum, count) => sum + count, 0)
  let place = 784 + groups * 16 + total * 17
  const frames = Array.from({ length: total }, () => drawFrame(random, legacy))
  const offsets = frames.map((frame) => {
    const start = place
    place += frame.length
    return start
  })
  const parts = [word(66), word(58), word(64), word(next(99) ? groups : 2000)]
  parts.push(drawPalette(random))
  let frame = 0
  for (const count of counts) {
    parts.push(word(0), word(next(99) ? count : 200_000), word(0), word(0))
    for (let index = 0; index < count; index++) {
      const name = Buffer.alloc(13)
      name.write(pick([`CPrS${eraId}x.pcx`, `cprl${eraId}X.pcx`, 'other.pcx']))
      parts.push(name)
    }
    for (let index = 0; index < count; index++)
      parts.push(word(offsets[frame++]))
  }
  const bytes = Buffer.concat([...parts, ...frames])
  return next(40) ? bytes : bytes.subarray(0, next(bytes.length))
}

const show = ({ rgba, ...image }) => [image, rgba.toString('hex')]

export default function* defFrameCases() {
  const random = createRandom(59)
  const { next, pick } = random
  for (let index = 0; index < 12_000; index++) {
    const eraId = pick([0, 1, 196, 197, 210])
    const legacy = !next(3)
    const bytes = drawFile(random, eraId, legacy)
    const frame = next(7)
    const options = legacy
      ? [{ legacyPortrait: true }]
      : pick([[], [{}], [{ legacyPortrait: false }]])
    yield [
      `frame ${index}`,
      (module) =>
        attempt(() => show(module.readDefFrame(bytes, frame, ...options))),
    ]
    const drawn = bytes.length > 800 && index % 3 === 0
    if (!drawn) continue
    const shifted = Buffer.from(bytes)
    yield [
      `portrait ${index}`,
      (module) =>
        attempt(() => show(module.readCreaturePortrait(shifted, eraId))),
    ]
    yield [
      `first portrait ${index}`,
      (module) => attempt(() => show(module.readCreaturePortrait(shifted, 0))),
    ]
  }
  for (let index = 0; index < 60; index++) {
    const eraId = pick([196, 197, 210])
    const bytes = drawFile(random, eraId, false, [100, 113])
    yield [
      `named portrait ${index}`,
      (module) =>
        attempt(() => show(module.readCreaturePortrait(bytes, eraId))),
    ]
  }
  const small = Buffer.alloc(900)
  const inputs = [null, 'text', new Uint8Array(900), Buffer.alloc(3), small]
  for (const bytes of inputs)
    for (const frame of [-1, 1.5, '0', NaN, 0, undefined])
      yield [
        `odd ${String(bytes).length} ${frame}`,
        (module) => [
          attempt(() => module.readDefFrame(bytes, frame)),
          attempt(() => module.readCreaturePortrait(bytes, frame)),
        ],
      ]
}
