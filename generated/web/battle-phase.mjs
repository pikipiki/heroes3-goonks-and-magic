export function battleCapabilities(state) {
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
export function battleTeamCapabilities(state) {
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
