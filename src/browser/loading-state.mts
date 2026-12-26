import { getLanguage } from './locale-state.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showAdventureLoadingMessage,
} from './ui/mui-runtime.mjs'

export interface LoadingSource {
  readonly mode?: string
  readonly dialogKind?: unknown
  readonly dialogPresentation?: unknown
  readonly sessionState?: number
  readonly windowToken?: number
}

const closedSessions = new Set<unknown>([0, 2, 7])
const lobbySession = 3
const startingSession = 5
const readyModes = new Set<unknown>(['map', 'town', 'battle'])
const loadingModes = new Set<unknown>(['loading', 'campaign-loading'])
const waitingModes = new Set<unknown>(['menu', 'dialog'])

const isReady = ({ mode, dialogPresentation }: LoadingSource) =>
  readyModes.has(mode) || (mode === 'dialog' && Boolean(dialogPresentation))

function createStatus(root: HTMLElement) {
  const status = document.createElement('section')
  status.className = 'mobile-loading-status'
  status.setAttribute('role', 'status')
  status.setAttribute('aria-live', 'polite')
  root.append(status)

  return status
}

function showMessage(status: HTMLElement) {
  const language = getLanguage() === 'fr' ? 'fr' : 'en'
  if (status.dataset.language === language) return

  const message = readMessage('adventureLoading.message', language)
  status.dataset.language = language
  showAdventureLoadingMessage(status, { message })
}

function createReturnWatcher() {
  let menuWindow: number | undefined
  let loadingWindow: number | undefined

  return {
    returned(state: LoadingSource) {
      if (state.mode !== 'menu' || state.dialogKind) return false

      if (closedSessions.has(state.sessionState)) return true

      if (state.sessionState !== lobbySession) return false

      if (state.windowToken === undefined) return false

      if (state.windowToken === menuWindow) return true

      loadingWindow ??= state.windowToken

      return state.windowToken !== loadingWindow
    },
    rest(state: LoadingSource) {
      loadingWindow = undefined
      if (state.mode === 'menu' && closedSessions.has(state.sessionState))
        menuWindow = state.windowToken
    },
  }
}

export function createLoadingState(root: HTMLElement) {
  const watcher = createReturnWatcher()
  let waiting = false
  let status: HTMLElement | null = null

  function followLaunch(state: LoadingSource, starting: boolean) {
    const connecting = state.sessionState === startingSession
    if (starting || connecting) waiting = true

    const backInLobby = !starting && state.mode === 'lobby' && !connecting
    if (isReady(state) || backInLobby) waiting = false

    const failed = waiting && watcher.returned(state)
    if (failed) waiting = false

    if (!waiting) watcher.rest(state)

    return failed
  }

  const isActive = (state: LoadingSource) =>
    state.sessionState === startingSession ||
    loadingModes.has(state.mode) ||
    (waiting && waitingModes.has(state.mode) && !state.dialogKind)

  return {
    update(state: LoadingSource, { starting = false } = {}) {
      const failed = followLaunch(state, starting)
      const active = isActive(state)
      root.dataset.uiLoading = String(active)
      if (active) {
        status ??= createStatus(root)
        showMessage(status)
      } else {
        disposeMaterialRoot(status, false)
        status?.remove()
        status = null
      }

      return failed
    },
  }
}
