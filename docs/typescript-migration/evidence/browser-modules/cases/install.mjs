import { createHash } from 'node:crypto'
import { describe, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  createDisk,
  createLocks,
  gameFiles,
  savedGames,
} from '../opfs-inputs.mjs'
import { freshCopy } from '../page-fixture.mjs'
import { playScreen } from '../screen-play.mjs'
import { settle } from '../virtual-clock.mjs'

const page =
  '<div id="status"></div><div id="mobile-app" data-mode="menu"></div>'
const hashOf = (bytes) => createHash('sha256').update(bytes).digest('hex')
const contents = ['first file', 'second file content'].map((text) =>
  Buffer.from(text),
)
const digest = async (_algorithm, bytes) => {
  const hash = createHash('sha256').update(bytes).digest()
  return new Uint8Array(hash).buffer
}
const engineHash = hashOf('engine')
const wasm = `vcmiclient.${engineHash.slice(0, 16)}.wasm`

function createManifest({ next, pick }) {
  const files = contents.map((bytes, index) => ({
    path: ['Data/a.lod', 'Mods/goonk/b.zip'][index],
    size: bytes.length,
    hash: hashOf(bytes),
    ...(index ? { url: `assets/${index}` } : {}),
    chunks: index
      ? [{ offset: 0, size: bytes.length, hash: hashOf(bytes) }]
      : [0, 5].map((offset) => ({
          offset,
          size: 5,
          hash: hashOf(bytes.subarray(offset, offset + 5)),
          url: `assets/${index}-${offset}`,
        })),
  }))
  return {
    engine: {
      wasm: next(15) ? wasm : 'vcmiclient.wasm',
      sha256: engineHash,
    },
    files: pick([files, files, files, files.slice(0, 1), []]),
  }
}

function createNetwork(random, journal) {
  const manifest = createManifest(random)
  const { next, pick } = random
  return async (address, options) => {
    const { pathname } = new URL(address)
    const name = pathname.split('/').at(-1)
    journal.push(['fetch', name, options?.cache])
    if (name === 'asset-manifest.json') {
      if (!next(20)) throw new TypeError('Load failed')
      return pick([true, ...Array(15).fill(false)])
        ? new Response('', { status: 503 })
        : Response.json(manifest)
    }
    const [index, offset] = name.split('-').map(Number)
    const bytes = contents[index]
    return new Response(
      offset === undefined ? bytes : bytes.subarray(offset, offset + 5),
    )
  }
}

const createStorage = (random) =>
  random.pick([
    undefined,
    {},
    ...Array(10).fill({
      getDirectory: async () => ({}),
      persist: random.pick([
        undefined,
        async () => true,
        async () => Promise.reject(new Error('refused')),
      ]),
      estimate: random.pick([
        async () => ({ quota: 4e9, usage: 0 }),
        async () => ({ quota: 4e9, usage: 0 }),
        async () => ({ quota: 4e9, usage: 0 }),
        async () => ({ quota: 4e9, usage: 0 }),
        async () => ({ quota: 10, usage: 5 }),
        undefined,
        async () => Promise.reject(new Error('refused')),
      ]),
    }),
  ])

const readiness = () =>
  globalThis.goonkAssetsReady.then(
    (result) => ['ready', result],
    (error) => ['failed', error.name, error.message],
  )

export async function prepare() {
  document.body.innerHTML = page
  globalThis.fetch = async () => new Response('', { status: 503 })
  globalThis.opfsDouble = { list: () => ({}) }
}

function play(_module, seed, address) {
  const random = createRandom(seed * 2654435)
  const { next, pick } = random
  speak(random)
  localStorage.clear()
  sessionStorage.clear()
  localStorage.setItem('player-setting', 'kept')
  if (!next(12)) localStorage.setItem('heroes-goonk.storage-failed', 'true')
  if (!next(3))
    localStorage.setItem(
      'heroes-goonk.asset-index.v1',
      JSON.stringify({
        'Data/a.lod': {
          hash: hashOf(contents[0]),
          size: contents[0].length,
        },
      }),
    )
  const requests = []
  return playScreen(
    page,
    async ({ stage, journal }) => {
      const files = { ...savedGames, ...(next(3) ? gameFiles : {}) }
      const disk = createDisk(files, journal, random, 25)
      globalThis.opfsDouble = disk
      await freshCopy(address)
      let outcome
      void readiness().then((result) => (outcome = result))
      for (let turn = 0; !outcome && turn < 1e5; turn++) await settle()
      journal.push(outcome, requests, describe(stage))
      journal.push(Object.entries(disk.stored), { ...localStorage })
      journal.push({ ...sessionStorage }, globalThis.goonkCacheStats)
      journal.push(
        globalThis.goonkAssetURLs?.map((file) => ({
          ...file,
          url: file.url?.split('/').at(-1),
          chunks: file.chunks.map(({ url, ...chunk }) => [
            chunk,
            url?.split('/').at(-1),
          ]),
        })),
      )
      journal.push(Object.keys(globalThis.goonkTemporaryBoot ?? {}))
      for (const path of Object.keys(savedGames))
        if (!(path in disk.stored)) throw new Error(`${path} was lost`)
    },
    {
      navigator: {
        storage: createStorage(random),
        locks: createLocks(requests, random),
      },
      fetch: createNetwork(random, requests),
      location: { href: 'http://localhost/game.html' },
      VCMI_WASM_URL: `./${wasm}`,
      crypto: { subtle: { digest } },
      setInterval: () => 0,
      setTimeout: () => 0,
      goonkAssetsReady: undefined,
      goonkAssetURLs: undefined,
      goonkCacheStats: undefined,
      goonkTemporaryBoot: undefined,
    },
  )
}

export default function* installCases() {
  yield* series(400, play)
}
