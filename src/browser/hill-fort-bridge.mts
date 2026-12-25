import { watchState } from './engine/engine-state.mjs'
import { canUseHillFort, sendHillFortOrder } from './engine/engine-gate.mjs'
import { createHillFort } from './hill-fort.mjs'
import { required } from './required-value.mjs'

interface FortSource {
  readonly mode?: string
  readonly dialogKind?: unknown
  readonly dialogPresentation?: unknown
  readonly windowToken?: number
}

interface FortSnapshot {
  readonly quote?: unknown
  readonly operation?: unknown
}

interface HillFortOptions {
  readonly root: HTMLElement
  readonly getState: () => FortSource
}

const snapshotAction = 0
const requestInterval = 160

const isRecord = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null

function detailOf(event: Event) {
  const detail: unknown = Reflect.get(event, 'detail')
  const [found] = [detail].filter(isRecord)

  return required(found, `${event.type} details`)
}

const waitsForFort = (state: FortSource) =>
  state.mode === 'dialog' &&
  !state.dialogKind &&
  !state.dialogPresentation &&
  Number.isInteger(state.windowToken)

function createNavigationSlot(root: HTMLElement) {
  const navigation = root.querySelector('.mobile-nav')
  let release: (() => void) | undefined

  return {
    get detached() {
      return release !== undefined
    },
    restore() {
      release?.()
      release = undefined
    },
    detach() {
      if (release) return

      const anchor = root.ownerDocument.createComment('')
      const shown = required(navigation, 'game navigation')
      shown.replaceWith(anchor)
      release = () => anchor.replaceWith(shown)
    },
  }
}

export function createHillFortBridge({ root, getState }: HillFortOptions) {
  let windowToken: number | undefined
  let snapshot: FortSnapshot | undefined
  let awaitingCommand: number | undefined
  let lastRequest = -Infinity
  const view = createHillFort({
    root,
    command(action, mask, hash, token) {
      awaitingCommand = action
      if (snapshot) snapshot = { ...snapshot, operation: undefined }

      sendHillFortOrder(action, mask, hash, token)
    },
  })
  const navigation = createNavigationSlot(root)

  function clear() {
    navigation.restore()
    windowToken = undefined
    snapshot = undefined
    awaitingCommand = undefined
    lastRequest = -Infinity
    view.update({})
  }

  window.addEventListener('goonk-hill-fort', (event) => {
    const data = detailOf(event)
    if (data.windowToken !== windowToken) return

    if (awaitingCommand !== undefined && data.action !== awaitingCommand) return

    awaitingCommand = undefined
    snapshot = data
  })

  watchState((state) => {
    if (windowToken === undefined) return

    const shown = required(state, 'goonk-state details')
    if (shown.windowToken !== windowToken) clear()
  })

  function requestSnapshot(token: number) {
    const now = performance.now()
    if (awaitingCommand !== undefined || (snapshot && !snapshot.quote)) return

    if (now - lastRequest < requestInterval) return

    lastRequest = now
    sendHillFortOrder(snapshotAction, 0, 0, token)
  }

  return {
    paint(source: HTMLCanvasElement) {
      const current = getState()
      if (
        current.windowToken === undefined ||
        !waitsForFort(current) ||
        !canUseHillFort()
      ) {
        if (windowToken !== undefined) clear()

        return false
      }

      if (current.windowToken !== windowToken) {
        clear()
        windowToken = current.windowToken
      }

      requestSnapshot(current.windowToken)
      if (!snapshot?.quote) {
        if (navigation.detached) clear()

        return false
      }

      navigation.detach()
      view.update({
        ...current,
        hillFort: snapshot.quote,
        hillFortOperation: snapshot.operation,
      })

      return view.paint(source)
    },
  }
}
