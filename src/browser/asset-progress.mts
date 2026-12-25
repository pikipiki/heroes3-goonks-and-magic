export type AssetState = 'download' | 'unpack' | 'verify' | 'write'
export type SyncPhase = 'download' | 'save' | 'ready'

interface SizedFile {
  readonly path: string
  readonly size: number
}

interface ActiveAsset {
  readonly file: string
  readonly size: number
  readonly loaded: number
  readonly speed: number
  readonly state: AssetState
}

export interface SyncProgress {
  readonly file: string | undefined
  readonly downloaded: number
  readonly received: number
  readonly reused: number
  readonly total: number
  readonly completed: number
  readonly remaining: number
  readonly totalBytes: number
  readonly loaded: number
  readonly percent: number
  readonly speed: number
  readonly active: readonly ActiveAsset[]
  readonly phase: SyncPhase
}

interface ProgressOptions {
  readonly now: () => number
  readonly onProgress: (progress: SyncProgress) => void
}

interface Sample {
  readonly time: number
  readonly loaded: number
}

const speedWindow = 1500

function createSpeedometer(start: number) {
  let first: Sample = { time: start, loaded: 0 }
  const later: Sample[] = []

  return (time: number, loaded: number) => {
    later.push({ time, loaded })
    let [oldest] = later
    while (later.length > 1 && oldest && oldest.time < time - speedWindow) {
      first = oldest
      later.shift()
      oldest = later[0]
    }

    return (loaded - first.loaded) / Math.max(0.1, (time - first.time) / 1000)
  }
}

export interface AssetItem {
  readonly file: string
  readonly size: number
  readonly measure: ReturnType<typeof createSpeedometer>
  loaded: number
  state: AssetState
}

export function createAssetProgress(
  files: readonly SizedFile[],
  { now, onProgress }: ProgressOptions,
) {
  const total = files.length
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  const active = new Map<string, AssetItem>()
  const counts = {
    downloaded: 0,
    received: 0,
    reused: 0,
    completed: 0,
    completedBytes: 0,
  }
  const measure = createSpeedometer(now())

  function emit(phase: SyncPhase = 'download') {
    const time = now()
    const current = [...active.values()].map((item) => ({
      file: item.file,
      size: item.size,
      loaded: item.loaded,
      speed: item.measure(time, item.loaded),
      state: item.state,
    }))
    const loaded = current.reduce(
      (sum, item) => sum + Math.min(item.size, item.loaded),
      counts.completedBytes,
    )
    const ratio = totalBytes ? (loaded / totalBytes) * 100 : 0
    onProgress({
      file: current[0]?.file,
      downloaded: counts.downloaded,
      received: counts.received,
      reused: counts.reused,
      total,
      completed: counts.completed,
      remaining: total - counts.completed,
      totalBytes,
      loaded,
      percent: phase === 'ready' ? 100 : Math.min(99.9, ratio),
      speed: measure(time, counts.received),
      active: current,
      phase,
    })
  }

  function complete(file: SizedFile) {
    counts.completed++
    counts.completedBytes += file.size
  }

  return {
    counts,
    emit,
    reuse(file: SizedFile) {
      counts.reused++
      complete(file)
    },
    begin(file: SizedFile): AssetItem {
      const item: AssetItem = {
        file: file.path,
        size: file.size,
        measure: createSpeedometer(now()),
        loaded: 0,
        state: 'download',
      }
      active.set(file.path, item)
      emit()

      return item
    },
    enter(item: AssetItem, state: AssetState) {
      item.state = state
      emit()
    },
    finish(file: SizedFile) {
      complete(file)
      active.delete(file.path)
      emit()
    },
  }
}

export type AssetProgress = ReturnType<typeof createAssetProgress>
