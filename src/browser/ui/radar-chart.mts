import type { RadarModel } from './radar-runtime.mjs'

interface RadarRecord {
  model: RadarModel
  disposed: boolean
  readonly observer: ResizeObserver
}

let runtime: Promise<typeof import('./radar-runtime.mjs')> | undefined
const load = (): Promise<typeof import('./radar-runtime.mjs')> =>
  (runtime ||= import('./radar-runtime.mjs'))
const charts = new WeakMap<Element, RadarRecord>()

export function useRadarChart(host: Element, model: RadarModel): () => void {
  const mounted = charts.get(host)
  const record: RadarRecord = mounted ?? {
    model,
    disposed: false,
    observer: new ResizeObserver(() => paint()),
  }
  if (!mounted) {
    charts.set(host, record)
    record.observer.observe(host)
  }
  record.model = model
  function paint(): void {
    if (!host.isConnected || !host.clientWidth || !host.clientHeight) return
    const current = record.model
    void load().then((module) => {
      if (record.disposed || !host.isConnected || record.model !== current)
        return
      module.renderRadar(host, { ...current, height: host.clientHeight })
    })
  }
  paint()
  return () => {
    record.disposed = true
    record.observer.disconnect()
    void runtime?.then((module) => module.disposeRadar(host))
    charts.delete(host)
  }
}
