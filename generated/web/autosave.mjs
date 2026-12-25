import { watchState } from './engine/engine-state.mjs'
import { sendOrder } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
const isRecord = (value) => typeof value === 'object' && value !== null
const isAccepted = (value) =>
  isRecord(value) &&
  typeof value['id'] === 'number' &&
  typeof value['accepted'] === 'boolean'
const isPersisted = (value) =>
  isRecord(value) &&
  typeof value['path'] === 'string' &&
  typeof value['ok'] === 'boolean' &&
  (value['error'] === undefined || typeof value['error'] === 'string')
const listenFor = (type, accepts, receive) =>
  window.addEventListener(type, (event) => {
    if ('detail' in event && accepts(event.detail)) receive(event.detail)
  })
export function createAutosave({
  request,
  onStatus = () => {},
  clock = () => Date.now(),
}) {
  let state = {}
  let pending = null
  let next = 0
  let lastSaved = null
  let afterBattle = false
  const status = (phase, error) =>
    onStatus({
      phase,
      lastSaved,
      error,
      pending: !!pending,
      interval: 10000,
      deferred: state.mode === 'battle',
    })
  const controller = {
    update(value) {
      const previous = state.mode
      state = value
      if (value.mode === 'battle') {
        afterBattle = true
        pending = null
        status('waiting')
      }
      const entered =
        (!lastSaved && previous !== value.mode) ||
        (value.mode === 'map' && previous === 'lobby')
      if (!value.autosaveAllowed || !(entered || afterBattle)) return
      afterBattle = false
      queueMicrotask(() => controller.tick())
    },
    tick() {
      if (pending && clock() - pending.at > 60000) {
        pending = null
        status('error', 'La sauvegarde précédente ne s’est pas terminée.')
      }
      if (pending) return
      if (!state.autosaveAllowed || state.heroMoving) {
        status('waiting')
        return
      }
      const file = state.onlineGame ? 'goonk-online-auto' : 'goonk-auto'
      pending = { id: ++next, at: clock(), file }
      status('saving')
      request(next)
    },
    accepted(answer) {
      if (pending?.id !== answer.id || answer.accepted) return
      pending = null
      status('waiting')
    },
    persisted(result) {
      if (!pending) return
      if (!result.path.toLowerCase().endsWith(`/${pending.file}.vsgm1`)) return
      pending = null
      if (result.ok) {
        lastSaved = clock()
        status('saved')
      } else status('error', result.error || 'Sauvegarde locale impossible.')
    },
  }
  return controller
}
export function installAutosave() {
  const controller = createAutosave({
    request: (saveId) => gameOrders.save(sendOrder, saveId),
    onStatus(value) {
      window.goonkAutosaveStatus = value
      window.dispatchEvent(
        new CustomEvent('goonk-autosave-status', { detail: value }),
      )
    },
  })
  watchState((state) => {
    if (isRecord(state)) controller.update(state)
  })
  listenFor('goonk-autosave-accepted', isAccepted, (answer) =>
    controller.accepted(answer),
  )
  listenFor('goonk-save-persisted', isPersisted, (result) =>
    controller.persisted(result),
  )
  window.addEventListener('goonk-save-now', () => controller.tick())
  setInterval(() => {
    if (!document.hidden) controller.tick()
  }, 10000)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) controller.tick()
  })
  return controller
}
