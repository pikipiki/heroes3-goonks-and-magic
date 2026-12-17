export function createRootSize(
  root,
  Observer = globalThis.ResizeObserver,
  events = globalThis,
) {
  let measured = null
  const forget = () => {
    measured = null
  }
  const measure = () => {
    if (!measured || !Observer)
      measured = { width: root.clientWidth, height: root.clientHeight }
    return measured
  }
  if (Observer) {
    new Observer(forget).observe(root)
    for (const type of ['resize', 'orientationchange'])
      events.addEventListener?.(type, forget)
    events.visualViewport?.addEventListener('resize', forget)
  }
  return {
    get width() {
      return measure().width
    },
    get height() {
      return measure().height
    },
  }
}
