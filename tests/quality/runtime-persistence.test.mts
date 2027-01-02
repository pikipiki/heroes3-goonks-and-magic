import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  createSaveScheduler,
  deleteSoloAutosave,
  persistSaveFiles,
} from '../../web/runtime-scheduling.mjs'
import { controlNetworkLimits } from './network-limit-fixture.mts'
import { required } from '../../src/browser/required-value.mts'
import {
  mountedStorage,
  engineSavingTwice,
  persistenceSession,
  STORAGE_ROOT as storageRoot,
  SAVE_DIRECTORY as saveDirectory,
  SOLO_SAVE_PATH as soloSavePath,
} from './runtime-persistence-fixture.mts'
import type { OptionalWorker } from './runtime-persistence-fixture.types.mts'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('coalesces repeated paths and runs a single follow-up after the in-flight write', async () => {
  const firstFlush = Promise.withResolvers<void>()
  const sync = vi
    .fn()
    .mockReturnValueOnce(firstFlush.promise)
    .mockResolvedValue(undefined)
  const save = createSaveScheduler({ sync })
  const first = save(soloSavePath)
  const duplicate = save(soloSavePath)

  await vi.advanceTimersByTimeAsync(0)

  expect(sync.mock.calls).toEqual([[[soloSavePath]]])

  const manual = save(saveDirectory + '/Manual.vsgm1')

  expect(sync).toHaveBeenCalledOnce()

  firstFlush.resolve()
  await Promise.all([first, duplicate])
  await vi.runAllTimersAsync()
  await manual

  expect(sync.mock.calls).toEqual([
    [[soloSavePath]],
    [[saveDirectory + '/Manual.vsgm1']],
  ])
})

it('waits for the engine call to return, then writes its saves once without a timer', async () => {
  const steps: string[] = []
  const pending: Promise<void>[] = []
  const sync = vi.fn(async () => {
    steps.push('write')
  })
  const save = createSaveScheduler({ sync })
  const engine = await engineSavingTwice({
    save: () => {
      steps.push('save')
      pending.push(save(soloSavePath))
    },
    finish: () => steps.push('engine returns'),
  })

  engine.run()

  expect(steps).toEqual(['save', 'save', 'engine returns'])
  expect(vi.getTimerCount()).toBe(0)

  await Promise.all(pending)

  expect(steps).toEqual(['save', 'save', 'engine returns', 'write'])
})

it('rejects every caller affected by a failed flush and can retry the same path', async () => {
  const failure = new Error('disk full')
  const sync = vi
    .fn()
    .mockRejectedValueOnce(failure)
    .mockResolvedValue(undefined)
  const onError = vi.fn()
  const save = createSaveScheduler({ sync, onError })
  const failed = Promise.allSettled([
    save(soloSavePath),
    save(soloSavePath),
    save('another-save'),
  ])

  await vi.runAllTimersAsync()

  expect(await failed).toEqual(
    Array.from({ length: 3 }, () => ({ status: 'rejected', reason: failure })),
  )
  expect(onError).toHaveBeenCalledExactlyOnceWith(failure)

  const retry = save(soloSavePath)

  await vi.runAllTimersAsync()

  await expect(retry).resolves.toBeUndefined()
})

it('flushes only the known autosaves in a matching mount and propagates worker errors', async () => {
  const { module, worker, filesystem, mount, entry } = mountedStorage()
  const onlineSavePath = saveDirectory + '/Goonk-online-auto.vsgm1'

  await persistSaveFiles(module, [soloSavePath, onlineSavePath])

  expect(
    worker.storeRemoteEntry.mock.calls.map((args) => args.slice(0, 3)),
  ).toEqual([
    [mount, soloSavePath, entry],
    [mount, onlineSavePath, entry],
  ])
  expect(worker.callWorker).toHaveBeenCalledExactlyOnceWith(
    'flush',
    { root: storageRoot },
    expect.any(Function),
  )
  expect(filesystem.syncfs).not.toHaveBeenCalled()

  const failure = new Error('worker write failed')

  worker.storeRemoteEntry.mockImplementationOnce(
    (mountPoint, path, save, finish) => finish(failure),
  )

  await expect(persistSaveFiles(module, [soloSavePath])).rejects.toBe(failure)
  expect(worker.callWorker).toHaveBeenCalledOnce()
})

it.each(['manual', 'no worker', 'missing mount', 'foreign root', 'subfolder'])(
  'uses compatible file synchronization for %s',
  async (scenario) => {
    const { module, filesystem, worker, mount }: OptionalWorker =
      mountedStorage()
    const path =
      scenario === 'manual' ? saveDirectory + '/Manual.vsgm1' : soloSavePath

    if (scenario === 'no worker') delete module.OPFS

    if (scenario === 'missing mount')
      filesystem.lookupPath.mockReturnValue({ node: {} })

    if (scenario === 'foreign root') mount.opts.root = '/elsewhere'

    if (scenario === 'subfolder') mount.opts.folder = 'other'

    await persistSaveFiles(module, [path])

    expect(filesystem.syncfs).toHaveBeenCalledExactlyOnceWith(
      false,
      expect.any(Function),
    )
    expect(worker.storeRemoteEntry).not.toHaveBeenCalled()
  },
)

it('deletes only the solo autosave while keeping online and manual slots', async () => {
  const { module, filesystem, worker, mount } = mountedStorage()

  await deleteSoloAutosave(module)

  expect(worker.removeRemoteEntry).toHaveBeenCalledExactlyOnceWith(
    mount,
    soloSavePath,
    expect.any(Function),
  )
  expect(worker.callWorker).toHaveBeenCalledOnce()
  expect(filesystem.syncfs).not.toHaveBeenCalled()

  filesystem.readdir.mockReturnValueOnce([
    'Manual.vsgm1',
    'Goonk-online-auto.vsgm1',
  ])
  await deleteSoloAutosave(module)

  expect(worker.removeRemoteEntry).toHaveBeenCalledOnce()

  mount.opts.folder = 'unrelated'

  await expect(deleteSoloAutosave(module)).rejects.toThrow(
    'Autosave storage is unavailable',
  )
  expect(worker.removeRemoteEntry).toHaveBeenCalledOnce()
})

it('keeps temporary saves in memory and unlinks the solo slot without OPFS', async () => {
  const { module, filesystem, worker } = mountedStorage()

  module.goonkTemporaryStorage = true
  await persistSaveFiles(module, [soloSavePath])
  await deleteSoloAutosave(module)

  expect(filesystem.unlink).toHaveBeenCalledExactlyOnceWith(soloSavePath)
  expect(filesystem.lookupPath).not.toHaveBeenCalled()
  expect(filesystem.syncfs).not.toHaveBeenCalled()
  expect(worker.callWorker).not.toHaveBeenCalled()
})

it('reports local save success without cloud copies, even if storage settings are inaccessible', async () => {
  const { module, events, toast, getItem, filesystem } = persistenceSession()

  getItem.mockImplementation(() => {
    throw new Error('storage disabled')
  })
  filesystem.readFile = vi.fn()

  const pending = module.persistLocalSave(soloSavePath)

  await vi.runAllTimersAsync()
  await pending

  expect(events).toEqual([{ path: soloSavePath, ok: true }])
  expect(filesystem.readFile).not.toHaveBeenCalled()
  expect(toast.classList.add).toHaveBeenCalledWith('hidden')
})

it('hides the save message once its fade has finished', async () => {
  const { module, toast } = persistenceSession()
  const fade = Promise.withResolvers<void>()

  toast.getAnimations.mockReturnValue([{ finished: fade.promise }])

  const pending = module.persistLocalSave(soloSavePath)

  await vi.advanceTimersByTimeAsync(0)
  await pending
  await vi.advanceTimersByTimeAsync(200)

  expect(toast.classList.add.mock.calls).toEqual([['opacity-0']])

  fade.resolve()
  fade.resolve()
  await vi.advanceTimersByTimeAsync(0)

  expect(toast.classList.add.mock.calls).toEqual([['opacity-0'], ['hidden']])
})

it('keeps the message of a new save that interrupts the previous fade', async () => {
  const { module, toast, filesystem } = persistenceSession()
  const fade = Promise.withResolvers<void>()

  toast.getAnimations.mockReturnValue([{ finished: fade.promise }])

  const pending = module.persistLocalSave(soloSavePath)

  await vi.advanceTimersByTimeAsync(0)
  await pending
  filesystem.syncfs.mockImplementation(() => {})
  void module.persistLocalSave(saveDirectory + '/Manual.vsgm1')
  fade.reject(new DOMException('The fade was cancelled.', 'AbortError'))
  await vi.advanceTimersByTimeAsync(100)

  expect(toast.classList.remove).toHaveBeenLastCalledWith('hidden', 'opacity-0')
  expect(toast.classList.add.mock.calls).toEqual([['opacity-0']])
})

it('reports temporary storage and does not upload even with a configured cloud key', async () => {
  const { module, label, events, getItem } = persistenceSession()

  module.goonkTemporaryStorage = true
  module.fsUpdate = vi.fn()
  getItem.mockReturnValue('abcde')

  const pending = module.persistLocalSave(soloSavePath)

  expect(label.replaceChildren).toHaveBeenLastCalledWith(
    'Sauvegarde temporaire dans cet onglet…',
  )

  await vi.runAllTimersAsync()
  await pending

  expect(events).toEqual([{ path: soloSavePath, ok: true }])
  expect(module.fsUpdate).not.toHaveBeenCalled()
})

it('copies a local save into the WASM heap only for a configured cloud request', async () => {
  const { module, filesystem, getItem } = persistenceSession(false)

  getItem.mockReturnValue('abcde')
  module._malloc = vi.fn().mockReturnValueOnce(0).mockReturnValueOnce(256)
  module.HEAPU8 = new Uint8Array(300)
  module.fsUpdate = vi.fn().mockResolvedValue(undefined)
  filesystem.readFile = vi.fn(() => new Uint8Array([2, 4, 6]))

  const pending = module.persistLocalSave(soloSavePath)

  await vi.runAllTimersAsync()
  await pending

  expect(module.fsUpdate).toHaveBeenCalledExactlyOnceWith(0, 256, 3)
  expect([...module.HEAPU8.slice(256, 259)]).toEqual([2, 4, 6])
  expect(
    new TextDecoder().decode(module.HEAPU8.slice(0, soloSavePath.length + 1)),
  ).toBe(soloSavePath + '\0')
})

it('announces persistence failure without cloud sync and bounds retained save logs', async () => {
  const { module, filesystem, events, browser, label, getItem } =
    persistenceSession()

  vi.spyOn(console, 'error').mockImplementation(() => {})

  const failure = new Error('disk full')

  filesystem.syncfs.mockImplementation((populate, finish) => finish(failure))

  const path = saveDirectory + '/Manual.vsgm1'

  for (let attempt = 0; attempt < 42; attempt++) {
    const pending = module.persistLocalSave(path)

    await vi.runAllTimersAsync()
    await pending
  }

  expect(events.at(-1)).toEqual({ path, ok: false, error: 'Error: disk full' })
  expect(getItem).not.toHaveBeenCalled()
  expect(label.replaceChildren).toHaveBeenLastCalledWith(
    'Sauvegarde locale non enregistrée. Réessaie avant de fermer le jeu.',
  )
  expect(browser.goonkRuntimeStats.saves).toHaveLength(40)
  expect(browser.goonkRuntimeStats.errors).toHaveLength(20)
})

it('hides a slow save message after a quarter of a second', async () => {
  const limits = controlNetworkLimits()
  const { module, toast, filesystem } = persistenceSession()

  filesystem.syncfs.mockImplementation(() => {})
  void module.persistLocalSave(saveDirectory + '/Manual.vsgm1')

  expect(limits.map(({ duration }) => duration)).toEqual([250])
  expect(toast.classList.add).not.toHaveBeenCalled()

  required(limits[0], 'network limit').expire()
  await vi.advanceTimersByTimeAsync(0)

  expect(toast.classList.add.mock.calls).toEqual([['hidden', 'opacity-0']])
})

it('keeps a new save message visible past the limit of the previous one', async () => {
  const limits = controlNetworkLimits()
  const { module, toast, filesystem } = persistenceSession()

  filesystem.syncfs.mockImplementation(() => {})
  void module.persistLocalSave(saveDirectory + '/Manual.vsgm1')
  void module.persistLocalSave(saveDirectory + '/Manual.vsgm1')
  required(limits[0], 'network limit').expire()
  await vi.advanceTimersByTimeAsync(0)

  expect(toast.classList.add).not.toHaveBeenCalled()

  required(limits[1], 'network limit').expire()
  await vi.advanceTimersByTimeAsync(0)

  expect(toast.classList.add).toHaveBeenCalledOnce()
})

it.each([null, 'too long for a key'])(
  'keeps a save local with the cloud key %s',
  async (key) => {
    const { module, filesystem, getItem, events } = persistenceSession()

    getItem.mockReturnValue(key)
    filesystem.readFile = vi.fn()
    module.fsUpdate = vi.fn()

    const pending = module.persistLocalSave(soloSavePath)

    await vi.runAllTimersAsync()
    await pending

    expect(events).toEqual([{ path: soloSavePath, ok: true }])
    expect(filesystem.readFile).not.toHaveBeenCalled()
    expect(module.fsUpdate).not.toHaveBeenCalled()
  },
)
