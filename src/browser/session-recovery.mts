import { announceState, interceptState } from './engine/engine-state.mjs'
import { orderSender } from './engine/engine-gate.mjs'
import { requestedHostedMatch } from './hosted-turn-notifications.mjs'
import { createRecoveryDialog } from './recovery-dialog.mjs'
import { listLocalSaves } from './recovery-saves.mjs'
import { createSessionRecovery } from './recovery-session.mjs'
import { required } from './required-value.mjs'
import type { CustomGame } from './recovery-progress.mjs'
import type {
  RecoveryEnvironment,
  RecoveryWindow,
} from './session-recovery.types.mts'

export { listLocalSaves } from './recovery-saves.mjs'
export { createSessionRecovery } from './recovery-session.mjs'

const tickPeriod = 1000
const mapSizes = [36, 72, 108, 144]

const isWhole = (value: unknown): value is number => Number.isInteger(value)

function isCustomGame(value: unknown): value is CustomGame {
  if (!Array.isArray(value) || value.length !== 5 || !value.every(isWhole))
    return false

  const [players = 0, humans = 0, size = 0] = value

  return (
    players >= 2 &&
    players <= 8 &&
    humans >= 1 &&
    humans <= players &&
    mapSizes.includes(size)
  )
}

function parseCustomGame(text: string | null) {
  try {
    const value: unknown = JSON.parse(text ?? 'null')

    return isCustomGame(value) ? value : null
  } catch {
    return null
  }
}

function readRequest({
  location,
  history,
}: Pick<RecoveryWindow, 'location' | 'history'>) {
  const url = new URL(location.href)
  const { searchParams } = url

  const consume = (name: string, present: boolean) => {
    if (!present) return false

    searchParams.delete(name)
    history.replaceState(null, '', url.href)

    return true
  }

  const consumeFlag = (name: string) =>
    consume(name, searchParams.get(name) === '1')

  const campaign = consumeFlag('new-campaign')
  const newGame = consumeFlag('new-game')
  const manual = consumeFlag('choose-save')
  const custom = parseCustomGame(searchParams.get('custom-game'))
  consume('custom-game', custom !== null)
  const skipResume = consume(
    'skip-autoresume',
    searchParams.has('skip-autoresume'),
  )

  return { campaign, newGame, manual, custom, skipResume, search: url.search }
}

function restartWithoutResume({ location }: Pick<RecoveryWindow, 'location'>) {
  const next = new URL(location.href)
  next.searchParams.set('skip-autoresume', '1')
  location.replace(next.href)
}

export function installSessionRecovery({
  win = window,
  doc = document,
}: RecoveryEnvironment = {}) {
  const dialog = createRecoveryDialog(doc, () => recovery.dismiss())
  const { search, ...request } = readRequest(win)
  const recovery = createSessionRecovery({
    ...request,
    hosted: Boolean(win.goonkHostedAlerts && requestedHostedMatch(search)),
    onRestart: () => restartWithoutResume(win),
    onMenu: (state) => announceState(win, state),
    listSaves: () => listLocalSaves(win.Module?.FS),
    command: orderSender(win),
    onStatus: (info) => {
      win.goonkSessionRecovery = info
      dialog.paint(info)
    },
  })
  const lifecycle = new AbortController()
  const { signal } = lifecycle
  interceptState(win, signal, (state) => {
    recovery.update(required(state, 'native state'))

    return recovery.intercept
  })
  const timer = win.setInterval(() => {
    if (!doc.hidden) recovery.tick()
  }, tickPeriod)
  doc.addEventListener(
    'visibilitychange',
    () => {
      if (!doc.hidden) recovery.wake()
    },
    { signal },
  )
  win.addEventListener('pageshow', () => recovery.wake(), { signal })

  return {
    recovery,
    dispose() {
      lifecycle.abort()
      win.clearInterval(timer)
      dialog.dispose()
    },
  }
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', () =>
      installSessionRecovery(),
    )
  else installSessionRecovery()
}
