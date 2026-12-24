import { combinations, createRandom, oddValues } from '../inputs.mjs'

const bytesOf = (size) =>
  Uint8Array.from({ length: size }, (_, index) => (index * 7 + size) & 255)

function createFile(size, journal, contents) {
  const data = bytesOf(size)
  const file = {
    size,
    slice(start, end) {
      journal.push(['slice', size, start, end])
      return data.slice(start, end)
    },
  }
  if (contents !== 'none')
    file.arrayBuffer = async () => {
      journal.push(['whole', size])
      if (contents === 'broken') throw new Error('unreadable')
      return contents === 'short' ? new ArrayBuffer(1) : data.buffer
    }
  return file
}

async function cacheSeries(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const blockBytes = pick([4, 8])
  const maxBytes = blockBytes * pick([1, 2, 5, 9])
  const read = (part) => (next(60) ? part : part.slice(0, next(3)))
  const cache = module.createAssetBlockCache({ maxBytes, blockBytes, read })
  const files = [3, 8, 17, 40, 70].map((size) =>
    createFile(
      size,
      journal,
      pick(['full', 'full', 'none', 'broken', 'short']),
    ),
  )
  const waiting = []
  for (let step = 0; step < 40; step++) {
    const file = pick(files)
    const target = new Uint8Array(80)
    const action = next(8)
    if (!action) waiting.push(cache.prefetch(file))
    else if (action === 1) await Promise.resolve()
    else if (action === 2) await Promise.all(waiting)
    else
      try {
        const place = [next(4), next(file.size + 9), next(file.size + 2)]
        if (!next(5)) place.splice(1, 2, file.size, 0)
        journal.push([cache.read(file, target, ...place), String(target)])
      } catch (error) {
        journal.push(error.message)
      }
    journal.push({ ...cache.stats })
  }
  journal.push(waiting[0] === waiting[1], await Promise.all(waiting))
  return journal
}

function withRequest(answer, action) {
  const { XMLHttpRequest: nativeRequest } = globalThis
  const { createObjectURL, revokeObjectURL } = URL
  const journal = []
  URL.createObjectURL = (blob) => {
    journal.push(['create', blob.size])
    return 'blob:test'
  }
  URL.revokeObjectURL = (address) => journal.push(['revoke', address])
  globalThis.XMLHttpRequest = class {
    open(...request) {
      journal.push(['open', ...request])
    }
    overrideMimeType(type) {
      journal.push(['type', type])
    }
    send() {
      Object.assign(this, answer)
    }
  }
  const restore = () => {
    globalThis.XMLHttpRequest = nativeRequest
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    if (!nativeRequest) delete globalThis.XMLHttpRequest
  }
  try {
    return [action(), journal]
  } catch (error) {
    return [error.message, journal]
  } finally {
    restore()
  }
}

function createFileSystem(journal) {
  const node = {
    stream_ops: {
      read: (...request) => journal.push(['own read', request.length]),
      write: (...request) => journal.push(['own write', request.length]),
      mmap: (...request) => journal.push(['own map', request.length]),
      seek: 'kept',
    },
    node_ops: {
      setattr: (_, attributes) => journal.push(['own attributes', attributes]),
      lookup: 'kept',
    },
  }
  const FS = {
    writeFile: (path, contents) => journal.push(['write', path, contents]),
    lookupPath: (path) => {
      journal.push(['lookup', path])
      return { node }
    },
  }
  return { FS, node }
}

function installSeries(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const { FS, node } = createFileSystem(journal)
  const size = next(6)
  const read = (target, ...place) => {
    target.fill(9)
    journal.push(['lazy', target.length, ...place])
    return place[1]
  }
  module.installAssetFile(FS, '/data/a', size, read)
  const target = new Uint8Array(4)
  const actions = [
    () => node.stream_ops.read({}, target, 1, 2, 3),
    () => node.stream_ops.write({}, target, 0, 1, 0),
    () => node.stream_ops.mmap({}, 4, 0, 1, 2),
    () => node.node_ops.setattr(node, { size: next(2) * 3 }),
    () => node.node_ops.setattr(node, { mode: 1 }),
    () => node.goonkMaterialize?.(pick([undefined, true, false])),
  ]
  for (let step = 0; step < 6; step++)
    journal.push([pick(actions)(), structuredClone(node.contents)])
  journal.push(Object.keys(node), Object.keys(node.stream_ops))
  return [journal, node.usedBytes, Object.keys(node.node_ops)]
}

const probe = `\0${String.fromCharCode(...Array(256).keys())}`

async function installModule(module, withWindow) {
  const journal = []
  const { FS, node } = createFileSystem(journal)
  const engine = { FS }
  if (withWindow) globalThis.window = {}
  try {
    withRequest({ status: 200, responseText: probe }, () =>
      module.installLazyAssets(engine, new Set(['/a'])),
    )
    const file = createFile(5, journal, 'full')
    engine.installLazyAsset('/a', { blob: file })
    journal.push(engine.isLazyAsset('/a'), engine.isLazyAsset('/b'))
    await engine.prefetchLazyAsset('/missing')
    await engine.prefetchLazyAsset('/a')
    const target = new Uint8Array(6)
    journal.push(node.stream_ops.read({}, target, 1, 9, 1), String(target))
    const shared =
      globalThis.window?.goonkPrefetchLazyAsset === engine.prefetchLazyAsset
    return [journal, engine.goonkAssetCache, Object.keys(engine), shared]
  } finally {
    delete globalThis.window
  }
}

async function prefetchPaths(module, paths, answer) {
  const journal = []
  const prefetchLazyAsset = async (path) => {
    journal.push(path)
    if (answer === 'fails') throw new Error('missing')
  }
  const engine = answer === 'absent' ? {} : { prefetchLazyAsset }
  const result = paths
    ? await module.prefetchGameAssets(engine, paths)
    : await module.prefetchGameAssets(engine)
  return [result, journal]
}

function readLargeFile(module, size) {
  const journal = []
  const read = (part) => {
    journal.push(part)
    return { length: part, subarray: (start, end) => [start, end] }
  }
  const file = { size, slice: (start, end) => end - start }
  const target = { set: (...part) => journal.push(part.at(-1)) }
  const cache = module.createAssetBlockCache({ read })
  const counts = [1, 2].map(() => cache.read(file, target, 0, size, 0))
  return [counts, journal, cache.stats]
}

export default function* lazyAssetsCases() {
  for (const size of [131072, 131073, 8388607, 8388608, 8388609, 9437184])
    yield [`large ${size}`, (module) => readLargeFile(module, size)]
  for (const answer of combinations({
    status: [200, 206, 404, 0],
    responseText: ['', '\0', '\0abc', '\0\uf7ff\uf780\u00fe', 'xab', probe],
  }))
    for (const size of [0, 1, 3, 256]) {
      const label = `${JSON.stringify(answer)} ${size}`
      yield [
        `block ${label}`,
        (module) =>
          withRequest(answer, () =>
            module.readBlobBlock(new Blob([bytesOf(size)])),
          ),
      ]
    }
  const damaged = probe.replace('\u0080', '\u0081')
  for (const responseText of [probe, damaged, `${probe} `])
    yield [
      `probe ${responseText.length} ${responseText === probe}`,
      (module) =>
        withRequest({ status: 200, responseText }, () =>
          module.installLazyAssets({ FS: {} }, new Set()),
        ),
    ]
  for (const blockBytes of [0, 1, 4, 65536, 16777217])
    for (const maxBytes of [0, 3, 4, undefined])
      yield [
        `budget ${blockBytes} ${maxBytes}`,
        (module) =>
          module.createAssetBlockCache({ blockBytes, maxBytes }).stats,
      ]
  yield ['defaults', (module) => module.createAssetBlockCache().stats]
  for (const file of [...oddValues, { size: NaN }, { size: 17 * 1048576 }])
    yield [
      `prefetch ${JSON.stringify(file)}`,
      (module) => module.createAssetBlockCache().prefetch(file),
    ]
  yield ['install in a page', (module) => installModule(module, true)]
  yield ['install without a page', (module) => installModule(module, false)]
  for (const answer of ['works', 'fails', 'absent'])
    for (const paths of [undefined, [], ['Data/a', '/abs/b', '']])
      yield [
        `paths ${answer} ${paths}`,
        (module) => prefetchPaths(module, paths, answer),
      ]
  for (let seed = 1; seed <= 3000; seed++)
    yield [`cache ${seed}`, (module) => cacheSeries(module, seed)]
  for (let seed = 1; seed <= 600; seed++)
    yield [`file ${seed}`, (module) => installSeries(module, seed)]
}
