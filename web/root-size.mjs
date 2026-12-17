export function createRootSize(root, Observer = globalThis.ResizeObserver) {
  let measured = null
  const measure = () => {
    if (!measured || !Observer)
      measured = { width: root.clientWidth, height: root.clientHeight }
    return measured
  }
  if (Observer)
    new Observer(() => {
      measured = null
    }).observe(root)
  return {
    get width() {
      return measure().width
    },
    get height() {
      return measure().height
    },
  }
}
