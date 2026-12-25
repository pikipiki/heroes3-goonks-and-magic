const viewports = new WeakMap()
const comparedEdges = ['left', 'top', 'width', 'height']
function viewportKey(view) {
  const visual = view.visualViewport
  return [
    view.innerWidth,
    view.innerHeight,
    visual?.width,
    visual?.height,
    visual?.offsetLeft,
    visual?.offsetTop,
    visual?.scale,
  ].join(':')
}
function refresh(view, state) {
  const next = viewportKey(view)
  if (next === state.key) return
  state.key = next
  state.value++
}
function watchViewport(view) {
  const state = { key: viewportKey(view), value: 0 }
  const changed = () => refresh(view, state)
  viewports.set(view, state)
  view.addEventListener('resize', changed)
  view.addEventListener('orientationchange', () => {
    state.value++
    changed()
  })
  view.visualViewport?.addEventListener('resize', changed)
  view.visualViewport?.addEventListener('scroll', changed)
  return state
}
function revision(view) {
  if (!view) return 0
  const state = viewports.get(view) ?? watchViewport(view)
  refresh(view, state)
  return state.value
}
export function touchGeometry(element) {
  const bounds = element.getBoundingClientRect()
  return {
    left: bounds.left,
    top: bounds.top,
    width: bounds.width ?? bounds.right - bounds.left,
    height: bounds.height ?? bounds.bottom - bounds.top,
    revision: revision(element.ownerDocument?.defaultView),
  }
}
export function sameTouchGeometry(element, before) {
  if (!before) return false
  const now = touchGeometry(element)
  return (
    now.revision === before.revision &&
    comparedEdges.every((edge) => Math.abs(now[edge] - before[edge]) < 1)
  )
}
export function localPointer(element, event) {
  const bounds = element.getBoundingClientRect()
  if (!bounds.width || !bounds.height) return null
  return {
    x: (event.clientX - bounds.left) * (element.clientWidth / bounds.width),
    y: (event.clientY - bounds.top) * (element.clientHeight / bounds.height),
  }
}
export const isPointerClick = (event) =>
  event.detail > 0 ||
  !!event.pointerType ||
  !!event.sourceCapabilities?.firesTouchEvents
