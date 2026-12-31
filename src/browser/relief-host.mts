import type {
  ReliefHost,
  ReliefHostOptions,
  ReliefView,
} from './relief-host.types.mjs'

function resize(host: HTMLElement, width: number, height: number): void {
  host.style.width = `${width}px`
  host.style.height = `${height}px`
}

function createHostElement(className: string): () => HTMLElement {
  let host: HTMLElement | undefined

  return () => {
    if (!host) {
      host = document.createElement('div')
      host.className = className
    }

    return host
  }
}

export function createReliefHost<Request, View extends ReliefView>(
  options: ReliefHostOptions<Request, View>,
): ReliefHost<Request, View> {
  const { className, attach, open: openView, onView, onFailure } = options
  const hostElement = createHostElement(className)
  let view: View | undefined
  let openName: string | undefined
  let isAwake = false
  let isShown = false
  let visit = 0

  function rest(): void {
    if (isAwake) {
      isAwake = false
      isShown = false
      view?.rest()
      hostElement().remove()
      onView('none')
    }
  }

  function close(): void {
    rest()
    visit += 1
    openName = undefined
    view?.close()
    view = undefined
  }

  function wakeWhenShown(): void {
    if (isAwake) {
      view?.wake()
    }
  }

  function onLeave(): void {
    close()
    onFailure()
  }

  function onShown(shown: boolean): void {
    isShown = shown

    if (isAwake) {
      onView(shown ? 'relief' : 'flat')
    }
  }

  async function open(request: Request): Promise<void> {
    const opened = visit

    const isWanted: () => boolean = () => opened === visit

    try {
      const place = { host: hostElement(), onShown, onLeave, isWanted }
      const next = await openView(request, place)

      if (isWanted()) {
        view = next
        wakeWhenShown()
      }
    } catch (error) {
      console.error(error)
      onLeave()
    }
  }

  function prepare(name: string, request: Request): boolean {
    if (openName !== name) {
      close()
      openName = name
      void open(request)
    }

    return view?.isReady() ?? false
  }

  function show(width: number, height: number): void {
    const host = hostElement()

    resize(host, width, height)

    if (!isAwake) {
      isAwake = true
      host.classList.toggle(`${className}--late`, !view?.isReady())
      attach(host)
      wakeWhenShown()
    }
  }

  function shownView(): View | undefined {
    return isShown ? view : undefined
  }

  return { prepare, show, rest, close, shownView }
}
