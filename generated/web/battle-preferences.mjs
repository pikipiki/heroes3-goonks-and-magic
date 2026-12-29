const viewKey = 'heroes-goonk.default-battle-view'
const movementKey = 'heroes-goonk.battle-one-click'
const spellKey = 'heroes-goonk.spell-one-click'
export const BATTLE_LOSS_PREFERENCE_KEY = 'heroes-goonk.battle-loss-estimates'
let movementFallback = false
let spellFallback = false
let lossesFallback = true
const available = (storage) => storage ?? globalThis.localStorage
function store(key, value, storage) {
  try {
    available(storage)?.setItem(key, value)
  } catch {
    return
  }
}
export function defaultBattleView(storage) {
  try {
    return available(storage)?.getItem(viewKey) === 'vertical'
      ? 'vertical'
      : 'classic'
  } catch {
    return 'classic'
  }
}
export function setDefaultBattleView(value, storage) {
  const view = value === 'vertical' ? 'vertical' : 'classic'
  store(viewKey, view, storage)
  return view
}
export function battleOneClick(storage) {
  try {
    return available(storage)?.getItem(movementKey) === 'true'
  } catch {
    return movementFallback
  }
}
export function setBattleOneClick(value, storage) {
  movementFallback = !!value
  store(movementKey, String(movementFallback), storage)
  globalThis.dispatchEvent?.(new Event('goonk-battle-click-preference'))
  return movementFallback
}
export function spellOneClick(storage) {
  try {
    return available(storage)?.getItem(spellKey) === 'true'
  } catch {
    return spellFallback
  }
}
export function setSpellOneClick(value, storage) {
  spellFallback = !!value
  store(spellKey, String(spellFallback), storage)
  return spellFallback
}
export function battleLossEstimates(storage) {
  try {
    const target = available(storage)
    return target
      ? target.getItem(BATTLE_LOSS_PREFERENCE_KEY) !== 'false'
      : lossesFallback
  } catch {
    return lossesFallback
  }
}
export function setBattleLossEstimates(value, storage) {
  lossesFallback = !!value
  store(BATTLE_LOSS_PREFERENCE_KEY, String(lossesFallback), storage)
  globalThis.dispatchEvent?.(new Event('goonk-battle-loss-preference'))
  return lossesFallback
}
