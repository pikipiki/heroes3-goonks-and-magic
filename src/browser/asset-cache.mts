import {
  createAssetProgress,
  type AssetProgress,
  type SyncProgress,
} from './asset-progress.mjs'
import {
  createAssetTransfer,
  damagedAsset,
  type FetchAsset,
  type ManifestFile,
} from './asset-transfer.mjs'

export const ROOT = '/home/web_user/.local/share/vcmi'

interface AssetDisk {
  readonly list: (
    root: string,
  ) => Promise<Readonly<Record<string, { readonly length?: number }>>>
  readonly write: (
    root: string,
    path: string,
    offset: number,
    bytes: Uint8Array,
    size: number,
  ) => Promise<unknown>
  readonly flush: (root: string) => Promise<unknown>
  readonly unlink?: (root: string, path: string) => Promise<unknown>
}

interface SyncOptions {
  readonly manifest: { readonly files: readonly ManifestFile[] }
  readonly opfs: AssetDisk
  readonly storage: Pick<Storage, 'getItem' | 'setItem'>
  readonly fetcher?: FetchAsset
  readonly onProgress?: (progress: SyncProgress) => void
  readonly concurrency?: number
  readonly now?: () => number
  readonly digest?: (bytes: Uint8Array<ArrayBuffer>) => string | Promise<string>
}

export interface SyncResult {
  readonly downloaded: number
  readonly reused: number
  readonly files: number
}

type AssetIndex = Record<string, unknown>

const indexKey = 'heroes-goonk.asset-index.v1'
const filesPerCheckpoint = 64
const largeFile = 4 * 1024 * 1024

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

async function digestBytes(bytes: Uint8Array<ArrayBuffer>) {
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))

  return Array.from(hash, (value) => value.toString(16).padStart(2, '0')).join(
    '',
  )
}

function readIndex(storage: SyncOptions['storage']): AssetIndex {
  try {
    const stored: unknown = JSON.parse(storage.getItem(indexKey) || '{}')

    return isRecord(stored) ? stored : {}
  } catch {
    return {}
  }
}

function assertPaths(files: readonly ManifestFile[]) {
  for (const { path } of files)
    if (
      !/^(Data|Maps|Mp3|Mods)\//.test(path) ||
      path.split('/').some((part) => !part || part === '.' || part === '..')
    )
      throw Error('Chemin de données incorrect')
}

function createDiskQueue(opfs: AssetDisk, storage: SyncOptions['storage']) {
  let last: Promise<unknown> = Promise.resolve()
  let checkpoint = Promise.resolve()

  function run(action: () => Promise<unknown>) {
    const task = last.then(action)
    last = task.catch(() => {})

    return task
  }

  async function store(snapshot: string) {
    await run(() => opfs.flush(ROOT))
    try {
      storage.setItem(indexKey, snapshot)
    } catch {}
  }

  return {
    run,
    save(index: AssetIndex) {
      const snapshot = JSON.stringify(index)
      checkpoint = checkpoint.then(() => store(snapshot))

      return checkpoint
    },
  }
}

interface Installation {
  readonly pending: readonly ManifestFile[]
  readonly index: AssetIndex
  readonly disk: ReturnType<typeof createDiskQueue>
  readonly progress: AssetProgress
  readonly options: Required<
    Pick<SyncOptions, 'opfs' | 'fetcher' | 'digest' | 'concurrency'>
  >
}

async function installAll({
  pending,
  index,
  disk,
  progress,
  options: { opfs, fetcher, digest, concurrency },
}: Installation) {
  const { counts, enter } = progress
  const open = createAssetTransfer(pending, fetcher, progress)
  const queue = pending.values()
  let sinceSave = 0
  let failure: unknown

  function save() {
    sinceSave = 0

    return disk.save(index)
  }

  async function install(file: ManifestFile) {
    const { path, size, hash } = file
    const item = progress.begin(file)
    if (!size)
      await disk.run(() => opfs.write(ROOT, path, 0, new Uint8Array(), 0))

    const read = open(file, item)
    for (const chunk of file.chunks) {
      if (failure) return

      const answer = read(chunk)
      const bytes = answer instanceof Uint8Array ? answer : await answer
      const { length } = bytes
      enter(item, 'verify')
      if (length !== chunk.size || (await digest(bytes)) !== chunk.hash)
        throw Error(damagedAsset(path))

      enter(item, 'write')
      await disk.run(() => opfs.write(ROOT, path, chunk.offset, bytes, size))
      counts.downloaded += length
      enter(item, 'download')
    }

    index[path] = { hash, size }
    sinceSave++
    progress.finish(file)
    if (sinceSave >= filesPerCheckpoint || size >= largeFile) await save()
  }

  async function work() {
    for (const file of queue) {
      if (failure) return

      try {
        await install(file)
      } catch (error) {
        failure ||= error
      }
    }
  }

  const allowed = Math.max(1, Math.min(8, Math.floor(concurrency) || 1))
  const workers = Math.min(pending.length, allowed)
  await Promise.all(Array.from({ length: workers }, work))
  await save()
  if (failure) throw failure
}

export async function syncAssets({
  manifest: { files },
  opfs,
  storage,
  fetcher = fetch,
  onProgress = () => {},
  concurrency = 8,
  now = () => performance.now(),
  digest = digestBytes,
}: SyncOptions): Promise<SyncResult> {
  const previous = readIndex(storage)
  assertPaths(files)
  const paths = new Set(files.map((file) => file.path))
  const existing = await opfs.list(ROOT)
  const index = { ...previous }
  const progress = createAssetProgress(files, { now, onProgress })
  const { counts, emit } = progress
  const pending = files.filter((file) => {
    const known = previous[file.path]
    const isInstalled =
      isRecord(known) &&
      known.hash === file.hash &&
      existing[`${ROOT}/${file.path}`]?.length === file.size
    if (isInstalled) progress.reuse(file)

    return !isInstalled
  })
  const obsolete = opfs.unlink
    ? Object.keys(previous).filter(
        (path) => !paths.has(path) && /^(Mods|Maps)\//.test(path),
      )
    : []

  const finish = () => {
    emit('ready')
    const { downloaded, reused } = counts

    return { downloaded, reused, files: files.length }
  }

  if (!pending.length && !obsolete.length) return finish()

  const disk = createDiskQueue(opfs, storage)
  const options = { opfs, fetcher, digest, concurrency }
  emit()
  const timer = setInterval(() => emit(), 250)
  try {
    await installAll({ pending, index, disk, progress, options })
    for (const path of obsolete) {
      await disk.run(async () => opfs.unlink?.(ROOT, path))
      delete index[path]
    }

    emit('save')
    await disk.save(index)

    return finish()
  } finally {
    clearInterval(timer)
  }
}
