interface MeasuredSize {
  readonly width: number
  readonly height: number
}

interface ViewportEvents {
  readonly addEventListener?: (type: string, listener: () => void) => void
  readonly visualViewport?: Pick<EventTarget, 'addEventListener'> | null
}

export function createRootSize(
  root: Element,
  Observer: typeof ResizeObserver | undefined = globalThis.ResizeObserver,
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
