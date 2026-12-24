import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { createRandom } from '../../../inputs.mjs'
import { attempt } from './attempt.mjs'

const names = ['a.txt', 'A.TXT', 'b.def', 'é.pcx', '', '../x', 'c\\d', 'long']
const columns = 23

function drawArchive({ next, pick }) {
  const count = next(5)
  const start = 92 + count * 32
  const directory = Buffer.alloc(start)
  directory.write(next(30) ? 'LOD\0' : 'LODX')
  directory.writeUInt32LE(next(30) ? count : count + 1, 8)
  const bodies = []
  let offset = start
  for (let index = 0; index < count; index++) {
    const place = 92 + index * 32
    const name = next(6) ? `${index}${pick(names.slice(0, 4))}` : pick(names)
    const raw = Buffer.from('content'.repeat(next(5)) + index)
    const packed = next(2) ? deflateSync(raw) : null
    const body = packed && !next(8) ? Buffer.from('broken') : (packed ?? raw)
    directory.write(name, place, 16, 'latin1')
    directory.writeUInt32LE(next(30) ? offset : pick([0, 9999]), place + 16)
    directory.writeUInt32LE(next(12) ? raw.length : next(40), place + 20)
    directory.writeUInt32LE(packed ? body.length : 0, place + 28)
    bodies.push(body)
    offset += body.length
  }
  const bytes = Buffer.concat([directory, ...bodies])
  return next(30) ? bytes : bytes.subarray(0, next(bytes.length))
}

function readArchive(module, bytes, options) {
  const archive = module.readEraArchive(Buffer.from(bytes), ...options)
  const extract = (name) =>
    attempt(() => archive.extract(name).toString('latin1'))
  return [
    Object.keys(archive),
    [archive, archive.names].map(Object.isFrozen),
    archive.source,
    archive.sha256,
    archive.names,
    [...archive.names, 'A.TXT', 'missing'].map(extract),
  ]
}

const oddCells = ['', ' 4 ', '1.5', '-1', 'x', '99999999999999999999', '+3']
const drawCell = ({ next, pick }, limit = 90) =>
  next(120) ? String(next(limit)) : pick(oddCells)

function drawCreature(random) {
  const { next, pick } = random
  const cells = Array.from({ length: 21 }, () => drawCell(random))
  if (next(4)) {
    cells[16] = '90'
    cells[20] = '90'
  }
  const line = [pick(['Imp', '"Imp', '']), pick(['Imps', '']), ...cells]
  if (!next(20)) line.length = columns - 1
  if (next(3)) line.push('"text')
  return line.join('\t')
}

function drawAnimation(random) {
  const { next, pick } = random
  const cells = Array.from({ length: 24 }, () => drawCell(random, 40))
  cells[1] = String(next(60))
  if (next(2)) cells[10] = '0'
  if (next(2)) cells[23] = '0'
  if (!next(90)) cells.length = 23
  else if (next(3)) cells.push(pick(['Imp', '', 'Gog']))
  return cells.join('\t')
}

function drawText({ next, pick }, draw) {
  const lines = Array.from({ length: next(6) }, () =>
    next(6) ? draw() : pick(['', '  ', 'header', 'a\tb']),
  )
  const headers = next(9) ? ['first', 'second'] : []
  const mark = next(4) ? '' : '\uFEFF'
  return mark + [...headers, ...lines].join(pick(['\n', '\r\n']))
}

function readCreatures(module, text, options) {
  const rows = module.readCreatureTable(text, ...options)
  const stats = rows.map((row) => attempt(() => module.creatureStats(row)))
  const parts = rows.flatMap((row) => [row, row.name, row.cost, row.damage])
  return [JSON.stringify(rows), [rows, ...parts].map(Object.isFrozen), stats]
}

function readFingerprint(module, content) {
  const folder = mkdtempSync(join(tmpdir(), 'goonk-fingerprint-'))
  const file = join(folder, 'source')
  writeFileSync(file, content)
  const result = module.sourceFingerprint(file)
  rmSync(folder, { recursive: true })
  return result
}

const caseOf = (label, action) => [
  label,
  (module) => attempt(() => action(module)),
]

export default function* resourceCases() {
  const random = createRandom(53)
  const { next, pick } = random
  for (let index = 0; index < 6_000; index++) {
    const bytes = drawArchive(random)
    const options = pick([[], [{}], [{ source: 'x', maxEntryBytes: 20 }]])
    yield caseOf(`archive ${index} ${bytes.toString('hex')}`, (module) =>
      readArchive(module, bytes, options),
    )
  }
  for (let index = 0; index < 6_000; index++) {
    const options = pick([[], [{}], [{ source: 'table' }]])
    const creatures = drawText(random, () => drawCreature(random))
    yield caseOf(`creatures ${creatures}`, (module) =>
      readCreatures(module, creatures, options),
    )
    const animations = drawText(random, () => drawAnimation(random))
    yield caseOf(`animations ${animations}`, (module) => {
      const rows = module.readCreatureAnimationTable(animations, ...options)
      return [JSON.stringify(rows), rows]
    })
  }
  for (const row of [null, undefined, {}, { eraId: 1.5 }, { eraId: 2 }])
    yield caseOf(`row ${JSON.stringify(row)}`, (module) =>
      module.creatureStats(row),
    )
  for (const bytes of [null, 'LOD\0', new Uint8Array(200)])
    yield caseOf(`not a buffer ${bytes}`, (module) =>
      module.readEraArchive(bytes),
    )
  for (const content of ['', 'abc', 'é'.repeat(next(500))])
    yield caseOf(`fingerprint ${content.length}`, (module) =>
      readFingerprint(module, content),
    )
  for (const location of [undefined, '', 'file:3'])
    yield caseOf(`error ${location}`, (module) => {
      throw new module.BridgeError('CODE', 'text', location)
    })
}
