import { createRandom } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const byteAt = (url, index) => (url.length * 31 + index * 7) & 255
const bytesOf = (url, start, end) =>
  Uint8Array.from({ length: end - start }, (_item, index) =>
    byteAt(url, start + index),
  )

function createFiles({ next, pick }) {
  const archive = {
    path: pick(['Data/one.lod', 'Data/two.snd', 'Data/one.txt', undefined]),
    url: 'https://game.test/archive',
    size: 64,
    chunks: [
      { offset: 0, size: 40 },
      { offset: 40, size: pick([24, 24, 24, 20]) },
    ],
  }
  const packed = [0, 1, 2].map((index) => ({
    path: `Data/small-${index}.def`,
    size: 6,
    chunks: [
      {
        offset: 0,
        size: 6,
        url: 'https://game.test/pack',
        packOffset: next(20) ? index * 6 : -6,
        packSize: next(9) ? 18 : 12,
      },
    ],
  }))
  const split = {
    path: 'Data/split.lod',
    url: 'https://game.test/unused',
    size: 30,
    chunks: [
      { offset: 0, size: 20, url: 'https://game.test/part-a' },
      { offset: 20, size: 10, url: 'https://game.test/part-b' },
    ],
  }
  return [archive, ...packed, split]
}

function createSource({ next }, journal) {
  const mode = next(4)
  const answer = (url, size, start, end) => {
    if (mode === 0 && next(3)) return bytesOf(url, 0, size)
    if (mode === 1 && !next(6)) return bytesOf(url, start, end - 1)
    if (mode === 2 && !next(6)) throw new Error('Connection lost')
    return bytesOf(url, start, end)
  }
  const waiting = []
  return {
    waiting,
    read: (...range) => {
      journal.push(['read', ...range])
      return answer(...range)
    },
    fetchBlock: (...range) => {
      journal.push(['fetch', ...range])
      return new Promise((resolve, reject) => {
        waiting.push(() => {
          try {
            resolve(answer(...range))
          } catch (error) {
            reject(error)
          }
        })
      })
    },
  }
}

function drawOptions({ next, pick }, journal) {
  if (!next(5)) return undefined
  const options = {
    concurrency: pick([1, 2, 6]),
    reserveBytes: pick([0, 0, 8, 30, 200]),
    trackProgress: !!next(2),
  }
  if (next(2)) options.onPlan = (bytes) => journal.push(['plan', bytes])
  return options
}

async function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const files = createFiles(random)
  const { waiting, ...transport } = createSource(random, journal)
  const reader = module.createTemporaryAssetReader({
    ...transport,
    maxBytes: pick([4, 16, 40, 64, 100, 400]),
    blockBytes: pick([4, 8, 16, 32, 100]),
    onFetch: (bytes) => journal.push(['progress', bytes]),
  })
  const readSome = () => {
    const file = pick(files)
    const target = new Uint8Array(24)
    const request = [next(4), next(21), next(file.size + 4)]
    try {
      journal.push([reader(file, target, ...request), [...target]])
    } catch (error) {
      journal.push([error.message, [...target]])
    }
  }
  const prefetchSome = () => {
    const paths = [...files.map((file) => file.path), 'Data/unknown']
    const entries = Array.from({ length: next(9) }, () => [
      pick(paths),
      next(66),
    ])
    reader.prefetch(entries, files, drawOptions(random, journal)).then(
      () => journal.push('prefetched'),
      (error) => journal.push(['stopped', error.message]),
    )
  }
  const answerOne = async () => {
    waiting.splice(next(waiting.length || 1), 1)[0]?.()
    await settle()
  }
  for (let step = 0; step < 24; step++)
    await pick([readSome, prefetchSome, answerOne, answerOne, answerOne])()
  while (waiting.length) await answerOne()
  return journal
}

function createRequest({ next }, journal) {
  return class PlainRequest {
    open(...request) {
      this.url = request[1]
      journal.push(['open', ...request])
    }
    overrideMimeType(type) {
      journal.push(type)
    }
    setRequestHeader(name, value) {
      journal.push([name, value])
      this.range = value.match(/\d+/g).map(Number)
    }
    send() {
      const kind = next(12)
      const [start, last] = this.range ?? [0, 19]
      this.status = this.range && kind > 2 ? 206 : pickStatus(kind)
      const [from, to] = this.status === 206 ? [start, last + 1] : [0, 20]
      this.contentRange = `bytes ${start}-${last}/${kind === 3 ? 21 : 20}`
      const text = Array.from(bytesOf(this.url, from, to), (value) =>
        String.fromCharCode(value | (next(2) ? 0xf700 : 0)),
      ).join('')
      this.responseText = kind > 3 && kind < 8 ? text.slice(1) : text
    }
    getResponseHeader(name) {
      return name === 'Content-Range' ? this.contentRange : null
    }
  }
}
const pickStatus = (kind) => (kind === 1 ? 404 : 200)

function createFetch({ next }, journal) {
  return async (url, options) => {
    journal.push(['fetch', url, options])
    const range = options.headers?.Range.match(/\d+/g).map(Number)
    const kind = next(8)
    const isPartial = range && kind > 1
    const [start, last] = range ?? [0, 19]
    const bytes = isPartial
      ? bytesOf(url, start, last + (kind === 2 ? 0 : 1))
      : bytesOf(url, 0, kind === 7 ? 19 : 20)
    const size = kind === 3 ? 21 : 20
    return {
      status: isPartial ? 206 : kind === 1 ? 404 : 200,
      headers: new Headers({
        'Content-Range': `bytes ${start}-${last}/${size}`,
      }),
      arrayBuffer: async () => bytes.buffer,
    }
  }
}

function createFileSystem(journal) {
  const nodes = new Map()
  return {
    nodes,
    mkdirTree: (path) => journal.push(['folder', path]),
    writeFile: (path, bytes) => {
      journal.push(['file', path, bytes.length])
      nodes.set(path, { stream_ops: {}, node_ops: {} })
    },
    lookupPath: (path) => ({ node: nodes.get(path) }),
  }
}

async function mount(module, seed) {
  const random = createRandom(seed)
  const { next } = random
  const journal = []
  const files = ['Data/a.lod', 'Maps/deep/b.h3m'].map((path) => ({
    path,
    url: `https://game.test/${path}`,
    size: 20,
    chunks: [
      { offset: 0, size: 12 },
      { offset: 12, size: 8 },
    ],
  }))
  const FS = createFileSystem(journal)
  const restore = stubGlobals({
    XMLHttpRequest: createRequest(random, journal),
    fetch: createFetch(random, journal),
    location: { href: 'https://game.test/play/' },
  })
  const onFetch = (bytes) => journal.push(['progress', bytes])
  try {
    const options = next(5) ? { onFetch } : undefined
    const mounted = module.mountTemporaryAssets({ FS }, files, options)
    if (next(2))
      await mounted.prefetch([[files[0].path, next(20)]], undefined).then(
        () => journal.push('prefetched'),
        (error) => journal.push(error.message),
      )
    for (const { stream_ops: stream, usedBytes } of FS.nodes.values())
      for (let step = 0; step < 3; step++) {
        const target = new Uint8Array(20)
        try {
          const count = stream.read({}, target, 0, 1 + next(20), next(20))
          journal.push([count, usedBytes, [...target]])
        } catch (error) {
          journal.push(error.message)
        }
      }
    return journal
  } finally {
    restore()
  }
}

async function transport(module, seed) {
  const random = createRandom(seed)
  const { next } = random
  const journal = []
  const url = 'https://game.test/Data/a.lod?version=2'
  const file = {
    path: 'Data/a.lod',
    url,
    size: 20,
    chunks: [{ offset: 0, size: 20 }],
  }
  const restore = stubGlobals({
    XMLHttpRequest: createRequest(random, journal),
    fetch: createFetch(random, journal),
    location: { href: 'https://game.test/play/' },
  })
  try {
    const reader = module.createTemporaryAssetReader({ blockBytes: 5 })
    for (let step = 0; step < 4; step++) {
      const target = new Uint8Array(20)
      try {
        journal.push([reader(file, target, 0, 1 + next(9), next(20)), target])
      } catch (error) {
        journal.push(error.message)
      }
      const reading = reader.prefetch([[file.path, next(20)]], [file])
      await reading.catch((error) => journal.push(error.message))
    }
    return journal
  } finally {
    restore()
  }
}

const kibibyte = 1024
const mebibyte = kibibyte * kibibyte

async function measureDefaults(module, size) {
  const journal = []
  const url = 'https://game.test/large'
  const chunks = [{ offset: 0, size }]
  const large = { path: 'Data/large.lod', url, size, chunks }
  const files = Array.from({ length: 9 }, (_item, index) => ({
    path: `Data/${index}`,
    url: `https://game.test/${index}`,
    size: 8 * mebibyte - (index === 6 ? 1 : 0),
    chunks: [{ offset: 0, size: 8 * mebibyte - (index === 6 ? 1 : 0) }],
  }))
  const waiting = []
  const reader = module.createTemporaryAssetReader({
    read: (...range) => {
      journal.push(range)
      return new Uint8Array(range[3] - range[2])
    },
    fetchBlock: (...range) => {
      journal.push(['fetch', ...range])
      return new Promise((resolve) => {
        waiting.push(() => resolve(new Uint8Array(range[3] - range[2])))
      })
    },
  })
  reader(large, new Uint8Array(1), 0, 1, size - 1)
  const entries = files.map((file) => [file.path, 0])
  const onPlan = (bytes) => journal.push(['plan', bytes])
  const done = reader.prefetch(entries, files, { onPlan })
  await settle()
  journal.push(waiting.length)
  while (waiting.length) {
    waiting.shift()()
    await settle()
  }
  await done
  for (const file of files) reader(file, new Uint8Array(1), 0, 1, 0)
  return journal
}

async function retryDownload(module, trackProgress) {
  const journal = []
  const url = 'https://game.test/pack'
  const file = { path: 'Data/a.lod', url, size: 40 }
  const files = [{ ...file, chunks: [{ offset: 0, size: 40 }] }]
  const reader = module.createTemporaryAssetReader({
    maxBytes: 100,
    blockBytes: 10,
    read: (_url, _size, start, end) => new Uint8Array(end - start),
    fetchBlock: async (_url, size, start, end) => {
      journal.push([start, end])
      return new Uint8Array(start === 20 ? size : end - start)
    },
  })
  for (const position of [0, 10, 20, 30, 0]) {
    const options = { trackProgress, reserveBytes: 50 }
    await reader.prefetch([[file.path, position]], files, options)
    journal.push(reader(files[0], new Uint8Array(40), 0, 40, position))
  }
  return journal
}

function replaceBlocks(module, reserveBytes, maxBytes) {
  const url = 'https://game.test/a'
  const chunks = [{ offset: 0, size: 40 }]
  const file = { path: 'Data/a.lod', url, size: 40, chunks }
  const other = { ...file, path: 'Data/b.lod', url: 'https://game.test/b' }
  const journal = []
  const reader = module.createTemporaryAssetReader({
    maxBytes,
    blockBytes: 10,
    read: (address, _size, start, end) => {
      journal.push([address, start, end])
      return new Uint8Array(end - start)
    },
    fetchBlock: async (address, size) => {
      journal.push(['whole', address])
      return new Uint8Array(size)
    },
  })
  const readBoth = () => {
    for (const position of [0, 10])
      for (const asset of [other, file])
        reader(asset, new Uint8Array(10), 0, 10, position)
  }
  readBoth()
  const options = { trackProgress: false, reserveBytes }
  return reader.prefetch([[file.path, 30]], [file], options).then(() => {
    readBoth()
    reader(file, new Uint8Array(10), 0, 10, 30)
    return journal
  })
}

const plainArchive = (name, size) => ({
  path: `Data/${name}.lod`,
  url: `https://game.test/${name}`,
  size,
  chunks: [{ offset: 0, size }],
})

async function planOne(module, size, options) {
  const journal = []
  const file = { ...plainArchive('one', size), path: 'Data/one.bin' }
  const reader = module.createTemporaryAssetReader({
    fetchBlock: async (...range) => {
      journal.push(range)
      return new Uint8Array(0)
    },
  })
  const onPlan = (bytes) => journal.push(['plan', bytes])
  await reader.prefetch([[file.path, 0]], [file], { ...options, onPlan })
  return journal
}

async function stopWhenFull(module) {
  const journal = []
  const files = [plainArchive('one', 80), plainArchive('two', 80)]
  const reader = module.createTemporaryAssetReader({
    maxBytes: 100,
    blockBytes: 10,
    fetchBlock: async (url, size) => {
      journal.push(url)
      return new Uint8Array(size)
    },
  })
  const entries = files.map((file) => [file.path, 0])
  const options = { concurrency: 1, trackProgress: false, reserveBytes: 15 }
  await reader.prefetch(entries, files, options)
  return journal
}

export default function* temporaryAssetsCases() {
  for (const size of [mebibyte - 2, mebibyte - 1, mebibyte, mebibyte + 1])
    yield [`defaults ${size}`, (module) => measureDefaults(module, size)]
  for (const tracked of [true, false])
    yield [`retry ${tracked}`, (module) => retryDownload(module, tracked)]
  for (const reserve of [0, 1, 5, 10, 19, 20, 21, 30, 40, 59, 60, 61])
    for (const limit of [58, 59, 60, 61, 70])
      yield [
        `reserve ${reserve} of ${limit}`,
        (module) => replaceBlocks(module, reserve, limit),
      ]
  for (const size of [56 * mebibyte - 1, 56 * mebibyte, 56 * mebibyte + 1])
    yield [`budget ${size}`, (module) => planOne(module, size)]
  for (const size of [1, 2])
    yield [
      `no budget ${size}`,
      (module) => planOne(module, size, { reserveBytes: 100 * mebibyte }),
    ]
  yield ['full store', (module) => stopWhenFull(module)]
  for (let seed = 1; seed <= 12000; seed++) {
    yield [`series ${seed}`, (module) => play(module, seed)]
    if (seed > 4000) continue
    yield [`mount ${seed}`, (module) => mount(module, seed)]
    yield [`transport ${seed}`, (module) => transport(module, seed)]
  }
}
