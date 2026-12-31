import { createReliefReturn } from './relief-return.mjs'
function resized(host, width, height) {
  host.style.width = `${width}px`
  host.style.height = `${height}px`
  return host
}
function createHostElement(className) {
  let host
  return () => {
    if (!host) {
      host = document.createElement('div')
      host.className = className
    }
    return host
  }
}
async function openSafely(openView, request, place) {
  try {
    return await openView(request, place)
  } catch (error) {
    console.error(error)
    place.onLeave('failed')
    return undefined
  }
}
export function createReliefHost(options) {
  const { className, attach, open: openView, onView, onFailure } = options
  const hostElement = createHostElement(className)
  const comeback = createReliefReturn()
  let view
  let openName
  let isAwake = false
  let isShown = false
  let visit = 0
  function rest() {
    if (isAwake) {
      isAwake = false
      isShown = false
      view?.rest()
      hostElement().remove()
      onView('none')
    }
  }
  function close() {
    rest()
    visit += 1
    openName = undefined
    view?.close()
    view = undefined
  }
  function wakeWhenShown() {
    if (isAwake) {
      view?.wake()
    }
  }
  function onLeave(reason) {
    close()
    if (!comeback.tryLater(reason)) {
      onFailure()
    }
  }
  function onShown(shown) {
    isShown = shown
    if (isAwake) {
      comeback.note(shown)
      onView(shown ? 'relief' : 'flat')
    }
  }
  async function open(request) {
    const opened = visit
    const isWanted = () => opened === visit
    const place = { host: hostElement(), onShown, onLeave, isWanted }
    const next = await openSafely(openView, request, place)
    if (isWanted()) {
      view = next
      wakeWhenShown()
    }
  }
  function prepare(name, request) {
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
  function show(width, height) {
    const host = resized(hostElement(), width, height)
    if (!isAwake) {
      isAwake = true
      host.classList.toggle(`${className}--late`, !view?.isReady())
      attach(host)
      wakeWhenShown()
    }
  }
  function shownView() {
    return isShown ? view : undefined
  }
  return { prepare, show, rest, close, shownView }
}
