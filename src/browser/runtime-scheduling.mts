import { required } from './required-value.mjs'
import { startWait } from './timed-wait.mjs'

type Finish = (error?: unknown, value?: unknown) => void

interface SaveMount {
  readonly opts?: { readonly root?: string; readonly folder?: unknown }
}

interface SaveFiles {
  readonly lookupPath: (path: string) => {
    readonly node: { readonly mount?: SaveMount }
  }
  readonly syncfs: (populate: boolean, finish: Finish) => void
  readonly readdir: (path: string) => readonly string[]
  readonly unlink: (path: string) => void
  readonly readFile: (path: string) => Uint8Array
}

interface FlushWorker {
  readonly callWorker: (
    action: 'flush',
    request: { readonly root: string },
    finish: Finish,
  ) => void
}

interface SaveWorker extends FlushWorker {
  readonly loadLocalEntry: (path: string, finish: Finish) => void
  readonly storeRemoteEntry: (
    mount: SaveMount,
    path: string,
    entry: unknown,
    finish: Finish,
  ) => void
}

interface RemovalWorker extends FlushWorker {
  readonly removeRemoteEntry: (
    mount: SaveMount,
    path: string,
    finish: Finish,
  ) => void
}

interface SaveStorage {
  readonly goonkTemporaryStorage?: boolean
  readonly FS: Pick<SaveFiles, 'lookupPath' | 'syncfs'>
  readonly OPFS?: Partial<SaveWorker>
}

export interface AutosaveStorage {
  readonly goonkTemporaryStorage?: boolean
  readonly FS: Pick<SaveFiles, 'lookupPath' | 'readdir' | 'unlink'>
  readonly OPFS: RemovalWorker
}

interface SaveModule extends SaveStorage {
  readonly FS: SaveFiles
  readonly HEAPU8: Uint8Array
  readonly _malloc: (size: number) => number
  readonly fsUpdate?: (
    name: number,
    data: number,
    size: number,
  ) => Promise<unknown>
  persistLocalSave?: (path: string) => Promise<void>
}

interface RuntimeStats {
  readonly saves: { at: number; durationMs: number; ok: boolean }[]
  readonly errors: string[]
}

interface SchedulerOptions {
  readonly sync: (paths: string[]) => Promise<unknown>
  readonly schedule?: (job: () => Promise<void>) => unknown
  readonly onError?: (error: unknown) => void
}

interface PendingSave {
  readonly resolve: () => void
  readonly reject: (error: unknown) => void
}

declare global {
  interface Window {
    goonkRuntimeStats?: RuntimeStats
  }
}

const saveRoot = '/home/web_user/.local/share/vcmi'
const soloAutosave = 'goonk-auto.vsgm1'
const autosavePaths = new Set(
  ['goonk-auto', 'goonk-online-auto'].map(
    (name) => `${saveRoot}/saves/${name}.vsgm1`,
  ),
)
const toastDuration = 250
const keptSaves = 40
const keptErrors = 20
const cloudKeyLength = 5

export function createSaveScheduler({
  sync,
  schedule = queueMicrotask,
  onError = console.error,
}: SchedulerOptions) {
  let running = false
  let scheduled = false
  const pending = new Map<string, PendingSave>()

  async function flush() {
    scheduled = false
    running = true
    const batch = [...pending]
    pending.clear()
    try {
      await sync(batch.map(([path]) => path))
      for (const [, save] of batch) save.resolve()
    } catch (error) {
      onError(error)
      for (const [, save] of batch) save.reject(error)
    } finally {
      running = false
      kick()
    }
  }

  function kick() {
    if (running || scheduled || !pending.size) return

    scheduled = true
    schedule(flush)
  }

  return (path: string) =>
    new Promise<void>((resolve, reject) => {
      const previous = pending.get(path)
      pending.set(path, {
        resolve() {
          previous?.resolve()
          resolve()
        },
        reject(error) {
          previous?.reject(error)
          reject(error)
        },
      })
      kick()
    })
}

const storageCall: (run: (finish: Finish) => void) => Promise<unknown> = (
  run,
) =>
  new Promise<unknown>((resolve, reject) =>
    run((error, value) => (error ? reject(error) : resolve(value))),
  )

const isSaveWorker: (
  worker: Partial<SaveWorker> | undefined,
) => worker is SaveWorker = (worker): worker is SaveWorker =>
  !!worker?.loadLocalEntry && !!worker.storeRemoteEntry && !!worker.callWorker

function savesMount(files: Pick<SaveFiles, 'lookupPath'>) {
  const { mount } = files.lookupPath(saveRoot).node

  return mount?.opts?.root === saveRoot && !mount.opts.folder ? mount : null
}

export async function persistSaveFiles(
  module: SaveStorage,
  paths: readonly string[],
): Promise<unknown> {
  if (module.goonkTemporaryStorage) return undefined

  const { FS: files, OPFS: worker } = module

  const synchronize: () => Promise<unknown> = () =>
    storageCall((done) => files.syncfs(false, done))

  if (
    !isSaveWorker(worker) ||
    !paths.every((path) => autosavePaths.has(path.toLowerCase()))
  )
    return synchronize()

  const mount = savesMount(files)
  if (!mount) return synchronize()

  for (const path of paths) {
    const entry = await storageCall((done) => worker.loadLocalEntry(path, done))
    await storageCall((done) =>
      worker.storeRemoteEntry(mount, path, entry, done),
    )
  }

  await storageCall((done) =>
    worker.callWorker('flush', { root: saveRoot }, done),
  )

  return undefined
}

export async function deleteSoloAutosave(
  module: Partial<AutosaveStorage> | undefined,
): Promise<void> {
  const files = required(module?.FS, 'autosave file system')
  const folder = `${saveRoot}/Saves`
  const file = files
    .readdir(folder)
    .find((name) => name.toLowerCase() === soloAutosave)
  if (!file) return

  const path = `${folder}/${file}`
  if (module?.goonkTemporaryStorage) {
    files.unlink(path)

    return
  }

  const mount = savesMount(files)
  if (!mount) throw new Error('Autosave storage is unavailable')

  const worker = required(module?.OPFS, 'autosave storage worker')
  await storageCall((done) => worker.removeRemoteEntry(mount, path, done))
  await storageCall((done) =>
    worker.callWorker('flush', { root: saveRoot }, done),
  )
}

function readCloudKey() {
  try {
    return localStorage.getItem('mp.v8key')
  } catch {
    return null
  }
}

async function copyToCloud(module: SaveModule, path: string) {
  const key = readCloudKey()
  if (module.goonkTemporaryStorage || !module.fsUpdate) return

  if (typeof key !== 'string' || key.length !== cloudKeyLength) return

  const bytes = module.FS.readFile(path)
  const encoded = new TextEncoder().encode(`${path}\0`)
  const name = module._malloc(encoded.length)
  const data = module._malloc(bytes.length)
  module.HEAPU8.set(encoded, name)
  module.HEAPU8.set(bytes, data)
  await module.fsUpdate(name, data, bytes.length)
}

function measureSaves(module: SaveModule, stats: RuntimeStats) {
  return createSaveScheduler({
    async sync(paths) {
      const start = performance.now()
      let saved = false
      try {
        await persistSaveFiles(module, paths)
        saved = true
      } finally {
        const durationMs = Math.round(performance.now() - start)
        stats.saves.push({ at: Date.now(), durationMs, ok: saved })
        if (stats.saves.length > keptSaves) stats.saves.shift()
      }
    },
    onError(error) {
      stats.errors.push(String(error))
      if (stats.errors.length > keptErrors) stats.errors.shift()
    },
  })
}

const announceSave: (detail: {
  path: string
  ok: boolean
  error?: string
}) => boolean = (detail) =>
  window.dispatchEvent(new CustomEvent('goonk-save-persisted', { detail }))

function fadeToast(toast: Element) {
  toast.classList.add('opacity-0')
  void Promise.all(
    toast.getAnimations().map((animation) => animation.finished),
  ).then(
    () => toast.classList.add('hidden'),
    () => {},
  )
}

export function installRuntimeScheduling(module: SaveModule): void {
  const stats: RuntimeStats = { saves: [], errors: [] }
  window.goonkRuntimeStats = stats
  const persist = measureSaves(module, stats)
  let cancelToast: (() => void) | undefined
  module.persistLocalSave = (path) => {
    const toast = document.querySelector('#save-toast')

    const describe: (text: string) => void | undefined = (text) =>
      toast?.querySelector('.save-toast__subtitle')?.replaceChildren(text)

    let failed = false
    cancelToast?.()
    const limit = startWait(toastDuration)
    cancelToast = limit.cancel
    void limit.finished.then(() => toast?.classList.add('hidden', 'opacity-0'))
    toast?.classList.remove('hidden', 'opacity-0')
    describe('Enregistrement sur cet appareil…')
    if (module.goonkTemporaryStorage)
      describe('Sauvegarde temporaire dans cet onglet…')

    return persist(path)
      .then(() => {
        announceSave({ path, ok: true })

        return copyToCloud(module, path)
      })
      .catch((error: unknown) => {
        failed = true
        cancelToast?.()
        toast?.classList.remove('hidden', 'opacity-0')
        announceSave({ path, ok: false, error: String(error) })
        console.error('Save persistence failed', error)
        describe(
          'Sauvegarde locale non enregistrée. Réessaie avant de fermer le jeu.',
        )
      })
      .finally(() => {
        if (!failed && toast) fadeToast(toast)
      })
  }
}
