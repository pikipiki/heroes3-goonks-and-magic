import { createHash } from 'node:crypto'
import { createRandom } from '../inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const mebibyte = 1024 * 1024
const delays = [0, 1, 40, 249, 250, 700, 1500, 1501, 4000]
const byteAt = (url, index) => (url.length * 17 + index * 5) & 255
const bytesOf = (url, start, size) =>
  Uint8Array.from({ length: size }, (_item, index) =>
    byteAt(url, start + index),
  )
const digest = async (bytes) =>
  `${bytes.length}:${bytes[0]}:${bytes[bytes.length - 1]}`
const hashOf = (url, start, size) =>
  `${size}:${byteAt(url, start)}:${byteAt(url, start + size - 1)}`

function createSingle(path, { next, pick }) {
  const url = `/files/${path}`
  const sizes = Array.from({ length: next(4) }, () => 1 + next(9))
  const size = sizes.reduce((sum, value) => sum + value, 0)
  let offset = 0
  const chunks = sizes.map((length) => {
    const start = offset
    offset += length
    const hash = next(40) ? hashOf(url, start, length) : 'wrong'
    return { offset: start, size: length, hash }
  })
  return { path, url, size, hash: pick(['v1', 'v2']), chunks }
}

function createSplit(path, { next }) {
  const file = createSingle(path, { next, pick: () => 'v1' })
  const chunks = file.chunks.map((chunk, index) => {
    const url = `/parts/${path}-${index}`
    return { ...chunk, url, hash: hashOf(url, 0, chunk.size) }
  })
  return { ...file, chunks }
}

function createPacked(path, { next }) {
  const url = `/packs/${next(3)}`
  const size = 1 + next(8)
  const packOffset = next(60) ? next(3) * 8 : pickInvalid(next)
  const packSize = next(60) ? 24 : 3 * mebibyte
  const chunk = { url, offset: 0, size, packOffset, packSize }
  const hash = hashOf(url, packOffset, size)
  return { path, size, hash: 'v1', chunks: [{ ...chunk, hash }] }
}
const pickInvalid = (next) => (next(2) ? -1 : 20)

function createManifest(random) {
  const { next, pick } = random
  const makers = [createSingle, createSplit, createPacked, createPacked]
  const files = Array.from({ length: next(9) }, (_item, index) => {
    const folder = pick(['Data', 'Maps', 'Mp3', 'Mods/deep'])
    return pick(makers)(`${folder}/${index}.bin`, random)
  })
  if (!next(60)) files.push(createSingle(pick(invalidPaths), random))
  if (!next(12)) {
    const large = createSplit('Data/large.lod', random)
    files.unshift({ ...large, size: large.size + 4 * mebibyte })
  }
  return { files }
}
const invalidPaths = ['Saves/1.gm', 'Data/../x', 'Data//x', 'Data/./x', 'Data/']

function createResponse({ next, pick, clock, journal }, url, options) {
  const range = options.headers.Range?.match(/\d+/g).map(Number)
  const isRanged = range && next(4) > 0
  const [start, last] = isRanged ? range : [0, -1]
  const size = isRanged ? last - start + 1 : undefined
  const failure = next(90)
  return (whole) => {
    const length = size ?? whole
    const extra = failure === 1 ? 1 : failure === 2 ? -1 : 0
    const bytes = bytesOf(url, start, Math.max(0, length + extra))
    const later = (value) =>
      new Promise((resolve) => clock.plan(pick(delays), () => resolve(value)))
    let sent = 0
    const read = async () => {
      if (sent >= bytes.length) return { done: true, value: undefined }
      const value = bytes.slice(sent, sent + 1 + next(9))
      sent += value.length
      if (failure === 3) throw new TypeError('Connection lost')
      return later({ done: false, value })
    }
    const releaseLock = () => journal.push([clock.now, 'released', url])
    const body = { getReader: () => ({ read, releaseLock }) }
    return {
      ok: failure !== 4,
      status: failure === 4 ? 503 : isRanged ? 206 : 200,
      body: next(4) ? body : pick([null, undefined, {}]),
      arrayBuffer: () => later(bytes.buffer),
    }
  }
}

function sizesOf({ files }) {
  const sizes = new Map(files.map((file) => [file.url, file.size]))
  for (const file of files)
    for (const chunk of file.chunks)
      if (chunk.url) sizes.set(chunk.url, chunk.packSize ?? chunk.size)
  return sizes
}

function createDisk({ next, pick, clock, journal }, files, index) {
  const perform = (name, ...request) => {
    journal.push([clock.now, name, ...request])
    return new Promise((resolve, reject) => {
      const answer = next(120) ? resolve : () => reject(new Error('Disk full'))
      clock.plan(pick(delays), answer)
    })
  }
  const stored = {}
  for (const file of files)
    if (index[file.path] && next(6))
      stored[`${dataFolder}/${file.path}`] = {
        length: file.size - (next(6) ? 0 : 1),
      }
  const disk = {
    list: async (root) => {
      journal.push(['list', root])
      return stored
    },
    write: (root, path, offset, bytes, size) =>
      perform('write', root, path, offset, [...bytes], size),
    flush: (root) => perform('flush', root),
  }
  if (next(5)) disk.unlink = (...request) => perform('unlink', ...request)
  return disk
}
const dataFolder = '/home/web_user/.local/share/vcmi'

function createStorage({ next, pick, clock, journal }, files) {
  const index = {}
  for (const file of files)
    if (next(2))
      index[file.path] = { hash: pick([file.hash, file.hash, 'v0']), size: 1 }
  if (!next(3)) index['Maps/old.h3m'] = { hash: 'v1', size: 3 }
  if (!next(3)) index['Mods/old/a.bin'] = { hash: 'v1', size: 3 }
  if (!next(3)) index['Data/old.lod'] = { hash: 'v1', size: 3 }
  const kind = next(20)
  const text = [null, '', '{broken', '{"Data/0.bin":3}'][kind]
  return {
    index: kind < 4 ? {} : index,
    getItem: (key) => {
      journal.push(['stored', key])
      return kind < 4 ? text : JSON.stringify(index)
    },
    setItem: (...entry) => {
      journal.push([clock.now, 'store', ...entry])
      if (kind === 5) throw new Error('Quota')
    },
  }
}

function repeat(clock, isFrozen) {
  const timers = new Set()
  return {
    setInterval: (action, duration) => {
      const timer = {}
      const plan = () =>
        clock.plan(duration, () => {
          if (!timers.has(timer)) return
          action()
          plan()
        })
      timers.add(timer)
      if (!isFrozen) plan()
      return timer
    },
    clearInterval: (timer) => timers.delete(timer),
  }
}

async function install(module, seed) {
  const clock = createClock()
  const journal = []
  const random = { ...createRandom(seed), clock, journal }
  const { next, pick } = random
  const manifest = createManifest(random)
  const sizes = sizesOf(manifest)
  const { index, ...storage } = createStorage(random, manifest.files)
  const fetcher = (url, options) => {
    journal.push([clock.now, 'fetch', url, options])
    const respond = createResponse(random, url, options)
    return new Promise((resolve) => {
      clock.plan(pick(delays), () => resolve(respond(sizes.get(url))))
    })
  }
  const restore = clock.install(repeat(clock, !next(6)))
  try {
    let finished = false
    const options = {
      manifest,
      opfs: createDisk(random, manifest.files, index),
      storage,
      fetcher,
      digest,
      concurrency: pick([undefined, 1, 2, 3, 8, 20, 0, NaN, 2.7]),
    }
    if (next(12))
      options.onProgress = (progress) => journal.push([clock.now, progress])
    module
      .syncAssets(options)
      .then(
        (result) => journal.push([clock.now, 'done', result]),
        (error) => journal.push([clock.now, 'failed', error.message]),
      )
      .finally(() => {
        finished = true
      })
    while (!finished) await clock.runUntil(clock.now + 100000)
    return journal
  } finally {
    restore()
  }
}

async function installManyFiles(module, count) {
  const journal = []
  const files = Array.from({ length: count }, (_item, index) => ({
    path: `Data/${index}.txt`,
    size: 0,
    hash: 'empty',
    chunks: [],
  }))
  const result = await module.syncAssets({
    manifest: { files },
    opfs: {
      list: async () => ({}),
      write: async (...request) => journal.push(request[1]),
      flush: async () => journal.push('flush'),
    },
    storage: {
      getItem: () => null,
      setItem: (key, text) => journal.push(text.length),
    },
    concurrency: 1,
  })
  return [result, journal]
}

async function verifyWithRealHash(module, isValid) {
  const bytes = bytesOf('/real', 0, 500)
  const hash = createHash('sha256').update(bytes).digest('hex')
  const chunk = { offset: 0, size: 500, hash: isValid ? hash : 'wrong' }
  const file = { path: 'Data/a.bin', url: '/real', size: 500, hash }
  const written = []
  const result = await module.syncAssets({
    manifest: { files: [{ ...file, chunks: [chunk] }] },
    opfs: {
      list: async () => ({}),
      write: async (...request) => written.push(request),
      flush: async () => {},
    },
    storage: { getItem: () => null, setItem: () => {} },
    fetcher: async () => new Response(bytes),
  })
  return [result, written]
}

async function countDownloads(module, concurrency) {
  let running = 0
  let most = 0
  const files = Array.from({ length: 12 }, (_item, index) => {
    const url = `/files/${index}`
    const chunk = { offset: 0, size: 3, hash: hashOf(url, 0, 3) }
    return { path: `Data/${index}`, url, size: 3, hash: 'v1', chunks: [chunk] }
  })
  const result = await module.syncAssets({
    manifest: { files },
    opfs: {
      list: async () => ({}),
      write: async () => {},
      flush: async () => {},
    },
    storage: { getItem: () => null, setItem: () => {} },
    digest,
    concurrency,
    fetcher: async (url) => {
      most = Math.max(most, ++running)
      await settle()
      running--
      return new Response(bytesOf(url, 0, 3))
    },
  })
  return [result, most]
}

async function installLargePack(module, packSize) {
  const url = '/packs/large'
  const hash = hashOf(url, 0, 4)
  const chunk = { url, offset: 0, size: 4, packOffset: 0, packSize, hash }
  const file = { path: 'Data/a.bin', size: 4, hash: 'v1', chunks: [chunk] }
  return module.syncAssets({
    manifest: { files: [file] },
    opfs: {
      list: async () => ({}),
      write: async () => {},
      flush: async () => {},
    },
    storage: { getItem: () => null, setItem: () => {} },
    digest,
    fetcher: async () => new Response(bytesOf(url, 0, packSize)),
  })
}

export default function* assetCacheCases() {
  for (const size of [2 * mebibyte - 1, 2 * mebibyte, 2 * mebibyte + 1])
    yield [`pack ${size}`, (module) => installLargePack(module, size)]
  for (const concurrency of [undefined, 1, 7, 8, 9, 20])
    yield [
      `together ${concurrency}`,
      (module) => countDownloads(module, concurrency),
    ]
  yield ['folder', (module) => module.ROOT]
  for (const isValid of [true, false])
    yield [`hash ${isValid}`, (module) => verifyWithRealHash(module, isValid)]
  for (const count of [63, 64, 65, 128, 130])
    yield [`${count} files`, (module) => installManyFiles(module, count)]
  for (let seed = 1; seed <= 4000; seed++)
    yield [`install ${seed}`, (module) => install(module, seed)]
}
