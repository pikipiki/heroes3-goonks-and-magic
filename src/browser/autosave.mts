import { watchState } from './engine/engine-state.mjs'
import { sendOrder } from './engine/engine-gate.mjs'
import { gameOrders } from './engine/game-orders.mjs'
export interface AutosaveStatus {
  readonly phase: 'waiting' | 'saving' | 'saved' | 'error'
  readonly lastSaved: number | null
  readonly error: string | undefined
  readonly pending: boolean
  readonly interval: number
  readonly deferred: boolean
}

interface AutosaveState {
  readonly dialogKind?: string
  readonly turn?: boolean
  readonly mode?: unknown
  readonly autosaveAllowed?: unknown
  readonly heroMoving?: unknown
  readonly onlineGame?: unknown
}

interface AcceptedSave {
  readonly id: number
  readonly accepted: boolean
}

interface PersistedSave {
  readonly path: string
  readonly ok: boolean
  readonly error?: string | undefined
}

interface PendingSave {
  readonly id: number
  readonly at: number
  readonly file: string
}

interface AutosaveOptions {
  readonly request: (id: number) => void
  readonly onStatus?: (status: AutosaveStatus) => void
  readonly clock?: () => number
}

export interface AutosaveController {
  update(value: AutosaveState): void
  tick(): void
  accepted(answer: AcceptedSave): void
  persisted(result: PersistedSave): void
}

const isRecord: (
  value: unknown,
) => value is Readonly<Record<string, unknown>> = (
  value,
): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null

const isAccepted: (value: unknown) => value is AcceptedSave = (
  value,
): value is AcceptedSave =>
  isRecord(value) &&
  typeof value['id'] === 'number' &&
  typeof value['accepted'] === 'boolean'

const isPersisted: (value: unknown) => value is PersistedSave = (
  value,
): value is PersistedSave =>
  isRecord(value) &&
  typeof value['path'] === 'string' &&
  typeof value['ok'] === 'boolean' &&
  (value['error'] === undefined || typeof value['error'] === 'string')

const listenFor: <Detail>(
  type: string,
  accepts: (value: unknown) => value is Detail,
  receive: (detail: Detail) => void,
) => void = (type, accepts, receive) =>
  window.addEventListener(type, (event) => {
    if ('detail' in event && accepts(event.detail)) receive(event.detail)
  })

export function createAutosave({
  request,
  onStatus = () => {},
  clock = () => Date.now(),
}: AutosaveOptions): AutosaveController {
  let state: AutosaveState = {}
  let pending: PendingSave | null = null
  let next = 0
  let lastSaved: number | null = null
  let afterBattle = false

  const status: (phase: AutosaveStatus['phase'], error?: string) => void = (
    phase,
    error,
  ) =>
    onStatus({
      phase,
      lastSaved,
      error,
      pending: !!pending,
      interval: 10000,
      deferred: state.mode === 'battle',
    })

  const controller: AutosaveController = {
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

export function installAutosave(): AutosaveController {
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
