import { createReliefReturn } from './relief-return.mjs'
import type { ReliefLeave } from './relief/contracts/graphics.types.mjs'
import type {
  ReliefHost,
  ReliefHostOptions,
  ReliefHostPlace,
  ReliefView,
} from './relief-host.types.mjs'

function resized(
  host: HTMLElement,
  width: number,
  height: number,
): HTMLElement {
  host.style.width = `${width}px`
  host.style.height = `${height}px`

  return host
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

async function openSafely<Request, View extends ReliefView>(
  openView: ReliefHostOptions<Request, View>['open'],
  request: Request,
  place: ReliefHostPlace,
): Promise<View | undefined> {
  try {
    return await openView(request, place)
  } catch (error) {
    console.error(error)
    place.onLeave('failed')

    return undefined
  }
}

export function createReliefHost<Request, View extends ReliefView>(
  options: ReliefHostOptions<Request, View>,
): ReliefHost<Request, View> {
  const { className, attach, open: openView, onView, onFailure } = options
  const hostElement = createHostElement(className)
  const comeback = createReliefReturn()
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

  function onLeave(reason: ReliefLeave): void {
    close()

    if (!comeback.tryLater(reason)) {
      onFailure()
    }
  }

  function onShown(shown: boolean): void {
    isShown = shown

    if (isAwake) {
      comeback.note(shown)
      onView(shown ? 'relief' : 'flat')
    }
  }

  async function open(request: Request): Promise<void> {
    const opened = visit

    const isWanted: () => boolean = () => opened === visit

    const place = { host: hostElement(), onShown, onLeave, isWanted }
    const next = await openSafely(openView, request, place)

    if (isWanted()) {
      view = next
      wakeWhenShown()
    }
  }

  function prepare(name: string, request: Request): boolean {
    if (comeback.isOverdue()) {
      onLeave('lost')
    }

    if (openName !== name && !comeback.isResting()) {
      close()
      openName = name
      void open(request)
    }

    return view?.isReady() ?? false
  }

  function show(width: number, height: number): void {
    const host = resized(hostElement(), width, height)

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
