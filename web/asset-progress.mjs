const speedWindow = 1500
function createSpeedometer(start) {
  let first = { time: start, loaded: 0 }
  const later = []
  return (time, loaded) => {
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
export function createAssetProgress(files, { now, onProgress }) {
  const total = files.length
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)
  const active = new Map()
  const counts = {
    downloaded: 0,
    received: 0,
    reused: 0,
    completed: 0,
    completedBytes: 0,
  }
  const measure = createSpeedometer(now())
  function emit(phase = 'download') {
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
  function complete(file) {
    counts.completed++
    counts.completedBytes += file.size
  }
  return {
    counts,
    emit,
    reuse(file) {
      counts.reused++
      complete(file)
    },
    begin(file) {
      const item = {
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
    enter(item, state) {
      item.state = state
      emit()
    },
    finish(file) {
      complete(file)
      active.delete(file.path)
      emit()
    },
  }
}
