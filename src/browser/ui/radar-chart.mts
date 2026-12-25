import type { RadarModel } from './radar-runtime.mjs'

type RadarRuntime = typeof import('./radar-runtime.mjs')

interface ChartRecord {
  model: RadarModel
  disposed: boolean
  readonly observer: ResizeObserver
}

let runtime: Promise<RadarRuntime> | undefined

const loadRuntime = () => (runtime ??= import('./radar-runtime.mjs'))

const charts = new WeakMap<Element, ChartRecord>()

function paint(host: Element, record: ChartRecord) {
  if (!host.isConnected || !host.clientWidth || !host.clientHeight) return

  const { model } = record
  void loadRuntime().then((module) => {
    if (record.disposed || !host.isConnected || record.model !== model) return

    module.renderRadar(host, { ...model, height: host.clientHeight })
  })
}

function createRecord(host: Element, model: RadarModel): ChartRecord {
  const observer = new ResizeObserver(() => paint(host, record))
  const record = { model, disposed: false, observer }
  charts.set(host, record)
  observer.observe(host)

  return record
}

export function useRadarChart(host: Element, model: RadarModel): () => void {
  const record = charts.get(host) ?? createRecord(host, model)
  record.model = model
  paint(host, record)

  return () => {
    record.disposed = true
    record.observer.disconnect()
    void runtime?.then((module) => module.disposeRadar(host))
    charts.delete(host)
  }
}
