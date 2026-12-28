const BANNER_STYLES = [0, 1, 2, 3, 4, 5, 6, 7, 8]
export function hasHenchmanBanner({ bannerStyle }) {
  return bannerStyle !== undefined && bannerStyle >= 0
}
function describeCompanion(state, controlsEnabled) {
  const { unit } = state
  if (!unit) {
    return { kind: 'empty' }
  }
  const kind = state.alive ? 'alive' : 'dead'
  const canDismiss = controlsEnabled
  const mayManage = controlsEnabled && kind === 'dead'
  const canResurrect = mayManage && Boolean(state.canResurrect)
  return { kind, unit, canDismiss, canResurrect }
}
function describeBanner(state, companion, canAct, holdingArtifact) {
  if (!companion || !state.bannerEnabled) {
    return null
  }
  const controlsEnabled = companion.canDismiss
  const equipped = hasHenchmanBanner(state)
  const showGiveHeld = holdingArtifact && Boolean(state.canEquipHeldBanner)
  const canGiveHeld = showGiveHeld && canAct
  const canUseBackpack = controlsEnabled && !equipped
  const canRemoveEquipped = controlsEnabled && equipped
  const canEquip = canUseBackpack && Boolean(state.canEquipBanner)
  const canReturn = canRemoveEquipped && Boolean(state.canReturnBanner)
  const styles = equipped
    ? BANNER_STYLES.map((style) => {
        const selected = style === state.bannerStyle
        const enabled = controlsEnabled && !selected
        return { style, selected, enabled }
      })
    : []
  return { equipped, styles, canEquip, canReturn, showGiveHeld, canGiveHeld }
}
export function describeHeroHenchman(
  { henchman: state, picked },
  { canAct = false, pending = false } = {},
) {
  if (!state) {
    return undefined
  }
  const { revision } = state
  const canSubmit = canAct && !pending
  const holdingArtifact = Boolean(picked)
  const controlsEnabled = canSubmit && !holdingArtifact
  const companion = describeCompanion(state, controlsEnabled)
  const present = companion.kind === 'empty' ? null : companion
  const banner = describeBanner(state, present, canSubmit, holdingArtifact)
  const candidates = (state.candidates || []).map((candidate) => {
    const enabled = controlsEnabled && Boolean(candidate.available)
    return { candidate, enabled }
  })
  return { state, revision, pending, companion, banner, candidates }
}
