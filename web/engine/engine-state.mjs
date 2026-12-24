const stateEvent = 'goonk-state'
export function watchState(receive) {
  const listener = ({ detail }) => receive(detail)
  window.addEventListener(stateEvent, listener)
  return () => window.removeEventListener(stateEvent, listener)
}
export function interceptState(source, signal, holds) {
  source.addEventListener(
    stateEvent,
    (event) => {
      if (holds(event.detail)) event.stopImmediatePropagation()
    },
    { capture: true, signal },
  )
}
export const announceState = (source, state) =>
  source.dispatchEvent(new CustomEvent(stateEvent, { detail: state }))
