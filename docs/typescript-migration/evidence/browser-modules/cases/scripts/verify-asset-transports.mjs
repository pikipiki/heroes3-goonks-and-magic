import crypto from 'node:crypto'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { createRandom } from '../../inputs.mjs'

const digest = (bytes) =>
  crypto.createHash('sha256').update(bytes).digest('hex')
const chunkLimit = 4 * 1024 * 1024

function split(bytes, random) {
  const parts = []
  for (let offset = 0; offset < bytes.length;) {
    const size = 1 + random.next(bytes.length - offset)
    parts.push(bytes.subarray(offset, (offset += size)))
  }
  return parts
}

function publish(random, count) {
  const stored = new Map()
  const files = []
  for (let index = 0; index < count; index++) {
    const bytes = Buffer.from(random.text('abc', 9))
    const url = random.pick([`./f${index}.bin`, `./d%20${index}.bin`])
    const direct = random.next(4)
    if (direct) stored.set(decodeURIComponent(url), bytes)
    let offset = 0
    const parts = split(bytes, random)
    const pack = Buffer.concat([Buffer.from('#'), bytes])
    const packed = !direct || random.next(2)
    const chunks = parts.map((part, order) => {
      const chunk = { offset, size: part.length, hash: digest(part) }
      const start = offset
      offset += part.length
      if (!packed) return chunk
      if (random.next(3)) {
        stored.set(`p${index}.bin`, pack)
        const packing = { packOffset: start + 1, packSize: pack.length }
        return { ...chunk, url: `./p${index}.bin`, ...packing }
      }
      stored.set(`c${index}-${order}.bin`, part)
      return { ...chunk, url: `./c${index}-${order}.bin` }
    })
    const file = { path: `Mods/${index}`, size: bytes.length }
    files.push({ ...file, hash: digest(bytes), chunks, ...(direct && { url }) })
  }
  return { stored, files }
}

const faults = {
  none() {},
  offset: ({ chunk }) => chunk && (chunk.offset += 1),
  size: ({ chunk }, value) => chunk && (chunk.size = value),
  hash: ({ chunk }) => chunk && (chunk.hash = digest('other')),
  start: ({ chunk }, value) => chunk && (chunk.packOffset = value),
  pack: ({ chunk }, value) => chunk && (chunk.packSize = value),
  chunkAddress: ({ chunk }) => chunk && (chunk.url = '../outside'),
  address: ({ file }) => (file.url = '../outside'),
  percent: ({ file }) => (file.url = '%'),
  noAddress: ({ file }) => delete file.url,
  length: ({ file }) => (file.size += 1),
  digest: ({ file }) => (file.hash = digest('else')),
  alias: ({ file, files }) => (file.url = files[0].url),
  missing: ({ stored }) => stored.delete([...stored.keys()][0]),
  changed({ stored }) {
    const [name, bytes] = [...stored][0] ?? []
    if (bytes?.length) stored.set(name, Buffer.alloc(bytes.length, 'z'))
  },
  shorter({ stored }) {
    const [name, bytes] = [...stored].at(-1) ?? []
    if (bytes?.length) stored.set(name, bytes.subarray(1))
  },
}
const values = [0, -1, 1.5, 3, chunkLimit + 1, undefined, NaN]

function run(module, { stored, files }) {
  const root = fs.mkdtempSync(path.join(tmpdir(), 'transport-case-'))
  const { openSync, closeSync } = fs
  const open = new Set()
  let most = 0
  fs.openSync = (...given) => {
    const descriptor = openSync(...given)
    most = Math.max(most, open.add(descriptor).size)
    return descriptor
  }
  fs.closeSync = (descriptor) => {
    open.delete(descriptor)
    closeSync(descriptor)
  }
  try {
    for (const [name, bytes] of stored)
      fs.writeFileSync(path.join(root, name), bytes)
    const before = most
    try {
      return [module.verifyAssetTransports(root, files), most, open.size]
    } catch ({ name, code, message }) {
      const text = message.replaceAll(root, 'root')
      return [name, code, text, most - before, open.size]
    }
  } finally {
    Object.assign(fs, { openSync, closeSync })
    fs.rmSync(root, { recursive: true, force: true })
  }
}

function largeFile() {
  const bytes = Buffer.alloc(chunkLimit + 5, 'goonk')
  const parts = [bytes.subarray(0, chunkLimit), bytes.subarray(chunkLimit)]
  const chunks = parts.map((part, order) => ({
    offset: order * chunkLimit,
    size: part.length,
    hash: digest(part),
    url: `./large${order}.bin`,
  }))
  const stored = new Map([['large.bin', bytes]])
  parts.forEach((part, order) => stored.set(`large${order}.bin`, part))
  const url = './large.bin'
  const file = { path: 'Data/large', size: bytes.length, hash: digest(bytes) }
  return { stored, files: [{ ...file, url, chunks }] }
}

export default function* transportCases() {
  yield ['large file', (module) => run(module, largeFile())]
  const random = createRandom(30)
  for (let index = 0; index < 3000; index++) {
    const count = index % 50 ? 1 + random.next(4) : 24
    const plan = publish(random, count)
    const name = random.pick(Object.keys(faults))
    const file = random.pick(plan.files)
    const chunk = random.pick(file.chunks)
    faults[name]({ ...plan, file, chunk }, random.pick(values))
    yield [`${name} ${index}`, (module) => run(module, plan)]
  }
}
