export type EngineState = WindowEventMap['goonk-state']['detail']

const stateEvent = 'goonk-state'

export function watchState(receive: (state: EngineState) => void) {
  const listener = ({ detail }: WindowEventMap['goonk-state']) =>
    receive(detail)

  window.addEventListener(stateEvent, listener)

  return () => window.removeEventListener(stateEvent, listener)
}

export function interceptState(
  source: Pick<Window, 'addEventListener'>,
  signal: AbortSignal,
  holds: (state: EngineState) => boolean,
) {
  source.addEventListener(
    stateEvent,
    (event) => {
      if (holds(event.detail)) event.stopImmediatePropagation()
    },
    { capture: true, signal },
  )
}

export const announceState = (
  source: Pick<Window, 'dispatchEvent'>,
  state: EngineState,
) => source.dispatchEvent(new CustomEvent(stateEvent, { detail: state }))
