import { battleOrders } from './engine/battle-orders.mjs'
import type { BattlePhaseState, NativeCommand } from './battle-state.mjs'

export interface PendingAutocombat {
  readonly enabled: boolean
  readonly started: number
  readonly round: number
  sent: number | null
}

export interface BattleAutocombatOptions {
  readonly command: NativeCommand
  readonly onChange?: (enabled: boolean | null) => void
  readonly onError?: (message: string) => void
  readonly clock?: () => number
  readonly retry?: number
  readonly timeout?: number
}

export interface BattleAutocombat {
  request(state: BattlePhaseState, enabled: unknown): boolean
  update(state: BattlePhaseState): void
  readonly pending: PendingAutocombat | null
}

export function createBattleAutocombat({
  command,
  onChange = () => {},
  onError = () => {},
  clock = () => Date.now(),
  retry = 500,
  timeout = 8000,
}: BattleAutocombatOptions): BattleAutocombat {
  let pending: PendingAutocombat | null = null

  const send = (request: PendingAutocombat): void => {
    request.sent = clock()
    battleOrders.setAutoCombat(command, request.enabled)
  }

  const clear = (): void => {
    pending = null
    onChange(null)
  }

  return {
    request(state, enabled) {
      if (
        pending ||
        state.mode !== 'battle' ||
        !(
          state.canAutoCombat === true ||
          (enabled && state.canQueueAutoCombat === true)
        )
      )
        return false

      pending = {
        enabled: !!enabled,
        started: clock(),
        sent: null,
        round: state.round ?? 0,
      }
      onChange(pending.enabled)
      if (state.canAutoCombat === true) send(pending)

      return true
    },
    update(state) {
      if (!pending) return

      if (state.mode !== 'battle' || (state.round ?? 0) < pending.round) {
        clear()

        return
      }

      if (state.autoCombat === pending.enabled) {
        clear()

        return
      }

      const now = clock()
      if (now - pending.started >= timeout) {
        clear()
        onError('Autocombat did not respond. Try again.')

        return
      }

      if (
        state.canAutoCombat === true &&
        (pending.sent === null || now - pending.sent >= retry)
      )
        send(pending)
    },
    get pending() {
      return pending
    },
  }
}
