import { createRandom } from '../inputs.mjs'

const root = '/home/web_user/.local/share/vcmi'
const assets = [
  { path: 'Data/a.lod', size: 8192 },
  { path: 'Data/b.snd', size: 4096 },
  { path: 'Maps/c.h3m', size: 4097 },
  { path: 'Mods/d.json', size: 0 },
  { path: 'Mp3/e.ogg' },
]
const paths = [
  ...assets.map(({ path }) => `${root}/${path}`),
  `${root}/Saves/one.vsgm1`,
  'Data/a.lod',
]
const mounts = [
  { mountpoint: root, opts: { root } },
  { mountpoint: root, opts: { root, folder: 'Saves' } },
  { mountpoint: '/other', opts: { root } },
  { mountpoint: root, opts: { root: '/other' } },
]

async function mountSeries(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const answer =
    (name) =>
    (...values) =>
      journal.push([name, ...structuredClone(values)])
  const original = {
    getRemoteSet(mount, callback) {
      journal.push(['own set', mount, this === undefined])
      callback(null, 'own set')
      return 'set returned'
    },
    loadRemoteEntry(mount, path, callback) {
      journal.push(['own entry', mount, path, this === undefined])
      callback(null, `own ${path}`)
      return 'entry returned'
    },
  }
  const opfs = {
    ...original,
    callWorker(command, request, callback) {
      journal.push([command, structuredClone(request), this === opfs])
      if (command === 'list') {
        const entries = { [paths[0]]: { length: 1 }, [paths[5]]: {} }
        callback(next(5) ? null : 'list failed', next(5) ? entries : {})
      } else if (command === 'mount-files') {
        const error = next(5) ? null : 'mount failed'
        const entries = request.files.map((file) =>
          next(4) ? { file: file.path } : null,
        )
        callback(error, next(6) ? entries.slice(next(2)) : undefined)
      } else callback()
    },
  }
  const release = module.batchGameMount(opfs, assets)
  for (let step = 0; step < 14; step++) {
    const mount = pick(mounts)
    const action = next(4)
    if (!action) journal.push(opfs.getRemoteSet(mount, answer('set')))
    else if (action < 3)
      journal.push(opfs.loadRemoteEntry(mount, pick(paths), answer('entry')))
    else await Promise.resolve()
  }
  await Promise.resolve()
  journal.push(release())
  journal.push(
    opfs.getRemoteSet === original.getRemoteSet,
    opfs.loadRemoteEntry === original.loadRemoteEntry,
  )
  return journal
}

export default function* gameMountCases() {
  for (let seed = 1; seed <= 6000; seed++)
    yield [`series ${seed}`, (module) => mountSeries(module, seed)]
}
