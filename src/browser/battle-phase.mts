import type { BattlePhaseState } from './battle-state.mjs'

export interface BattleCapabilities {
  readonly tactics: boolean
  readonly combatReady: boolean
  readonly targeting: boolean
  readonly move: boolean
  readonly magic: boolean
  readonly endTactics: boolean
}

export interface BattleTeamCapabilities {
  readonly retreat: boolean
  readonly auto: boolean
}

export function battleCapabilities(
  state: BattlePhaseState,
): BattleCapabilities {
  const tactics = state.tacticsMode === true
  const manual =
    !!state.canAct && !state.autoCombat && state.manualControl !== false
  const combatReady = manual && !tactics && (state.round ?? 0) > 0
  const targeting =
    state.mode === 'battle' &&
    state.spellTargeting === true &&
    !state.autoCombat &&
    state.manualControl !== false &&
    !tactics &&
    (state.round ?? 0) > 0

  return {
    tactics,
    combatReady,
    targeting,
    move: targeting || (manual && (tactics || combatReady)),
    magic: combatReady && state.canUseMagic !== false,
    endTactics: tactics && !!state.canEndTactics && !state.autoCombat,
  }
}

export function battleTeamCapabilities(
  state: BattlePhaseState,
): BattleTeamCapabilities {
  return {
    retreat:
      state.mode === 'battle' &&
      battleCapabilities(state).combatReady &&
      state.canRetreat === true &&
      !state.autoCombat,
    auto:
      state.mode === 'battle' &&
      (state.canAutoCombat === true ||
        state.canQueueAutoCombat === true ||
        battleCapabilities(state).targeting),
  }
}
