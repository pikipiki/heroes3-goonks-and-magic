export type LaunchAction = 20 | 23 | 47

export interface PendingLaunch {
  readonly action: LaunchAction
  readonly at: number
  readonly failed: boolean
}

export interface MenuState {
  readonly mode: string
  readonly launchAction?: unknown
  readonly lobbyReady?: boolean
}

export interface MenuLaunchOptions {
  readonly onChange?: (pending: PendingLaunch | null) => void
  readonly clock?: () => number
  readonly timeout?: number
}

export interface MenuLaunch {
  begin(action: number, mode: string): boolean
  observe(state: MenuState): void
  tick(): void
  clear(): void
  readonly pending: PendingLaunch | null
}

const destinations = new Map<unknown, string>([
  [20, 'lobby'],
  [23, 'load'],
  [47, 'campaign'],
])
const isLaunchAction = (action: unknown): action is LaunchAction =>
  destinations.has(action)

export function createMenuLaunch({
  onChange = () => {},
  clock = () => Date.now(),
  timeout = 25000,
}: MenuLaunchOptions = {}): MenuLaunch {
  let pending: PendingLaunch | null = null
  const clear = (): void => {
    pending = null
    onChange(null)
  }
  return {
    begin(action, mode) {
      if (!isLaunchAction(action) || mode !== 'menu') return true
      if (pending) return false
      pending = { action, at: clock(), failed: false }
      onChange(pending)
      return true
    },
    observe(state) {
      if (!pending && state.mode === 'connecting') {
        pending = {
          action: isLaunchAction(state.launchAction) ? state.launchAction : 20,
          at: clock(),
          failed: false,
        }
        onChange(pending)
      }
      if (!pending) return
      if (
        (state.mode === destinations.get(pending.action) && state.lobbyReady) ||
        (pending.action === 47 &&
          ['campaign-scenario', 'campaign-intro', 'campaign-loading'].includes(
            state.mode,
          )) ||
        ['map', 'town', 'battle', 'dialog'].includes(state.mode)
      )
        clear()
    },
    tick() {
      if (pending && !pending.failed && clock() - pending.at >= timeout) {
        pending = { ...pending, failed: true }
        onChange(pending)
      }
    },
    clear,
    get pending() {
      return pending
    },
  }
}

export function restartLaunchURL(href: string, action: number): string {
  const url = new URL(href)
  for (const key of ['new-game', 'choose-save', 'new-campaign', 'custom-game'])
    url.searchParams.delete(key)
  const newGame = action === 47 ? 'new-campaign' : 'new-game'
  url.searchParams.set(action === 23 ? 'choose-save' : newGame, '1')
  return url.href
}
