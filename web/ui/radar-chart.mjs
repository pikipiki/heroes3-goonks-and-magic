let runtime
const loadRuntime = () => (runtime ??= import('./radar-runtime.mjs'))
const charts = new WeakMap()
function paint(host, record) {
  if (!host.isConnected || !host.clientWidth || !host.clientHeight) return
  const { model } = record
  void loadRuntime().then((module) => {
    if (record.disposed || !host.isConnected || record.model !== model) return
    module.renderRadar(host, { ...model, height: host.clientHeight })
  })
}
function createRecord(host, model) {
  const observer = new ResizeObserver(() => paint(host, record))
  const record = { model, disposed: false, observer }
  charts.set(host, record)
  observer.observe(host)
  return record
}
export function useRadarChart(host, model) {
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
