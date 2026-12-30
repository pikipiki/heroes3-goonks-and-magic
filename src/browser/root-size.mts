import type {
  MeasuredSize,
  RootSizeObserver,
  RootSizeTarget,
  ViewportEvents,
} from './root-size.types.mjs'

export function createRootSize(
  root: RootSizeTarget,
  Observer: RootSizeObserver | undefined = globalThis.ResizeObserver,
  events: ViewportEvents = globalThis,
): MeasuredSize {
  let measured: MeasuredSize | null = null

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
