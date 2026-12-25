import { ROOT } from './asset-cache.mjs'
const lazyFrom = 4096
export function batchGameMount(opfs, assets) {
  const { getRemoteSet, loadRemoteEntry } = opfs
  const assetSizes = new Map(
    assets.map((file) => [`${ROOT}/${file.path}`, file.size]),
  )
  let queue = []
  let listed = false
  function mountQueue() {
    const batch = queue
    queue = []
    const files = batch.map(({ path }) => ({
      path: path.slice(ROOT.length),
      lazy: Number(assetSizes.get(path)) > lazyFrom,
    }))
    opfs.callWorker('mount-files', { root: ROOT, files }, (error, entries) => {
      batch.forEach(({ mount, path, callback }, index) => {
        const entry = entries?.[index]
        if (!error && entry) callback(null, entry)
        else loadRemoteEntry(mount, path, callback)
      })
    })
  }
  opfs.getRemoteSet = (mount, callback) => {
    const { root, folder } = mount.opts
    if (root !== ROOT || mount.mountpoint !== ROOT || folder)
      return getRemoteSet(mount, callback)
    opfs.callWorker(
      'list',
      { root: ROOT, retainFileHandles: true },
      (error, entries) => {
        if (error) {
          getRemoteSet(mount, callback)
          return
        }
        listed = true
        for (const [path, entry] of Object.entries(entries)) entry.path = path
        callback(null, { type: 'remote', entries })
      },
    )
  }
  opfs.loadRemoteEntry = (mount, path, callback) => {
    if (!listed || mount.opts.root !== ROOT || !assetSizes.has(path))
      return loadRemoteEntry(mount, path, callback)
    queue.push({ mount, path, callback })
    if (queue.length === 1) queueMicrotask(mountQueue)
  }
  return () => {
    opfs.getRemoteSet = getRemoteSet
    opfs.loadRemoteEntry = loadRemoteEntry
    if (listed) opfs.callWorker('release-mount', { root: ROOT }, () => {})
  }
}
