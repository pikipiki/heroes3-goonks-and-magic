let runtime
const load = () => (runtime ||= import('./radar-runtime.mjs'))
const charts = new WeakMap()
export function useRadarChart(host, model) {
  const mounted = charts.get(host)
  const record = mounted ?? {
    model,
    disposed: false,
    observer: new ResizeObserver(() => paint()),
  }
  if (!mounted) {
    charts.set(host, record)
    record.observer.observe(host)
  }
  record.model = model
  function paint() {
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
