import type {
  PreferenceReader,
  PreferenceStorage,
} from './storage-platform.mjs'

export type BattleView = 'vertical' | 'classic'

const viewKey = 'heroes-goonk.default-battle-view'
const movementKey = 'heroes-goonk.battle-one-click'
const spellKey = 'heroes-goonk.spell-one-click'
export const BATTLE_LOSS_PREFERENCE_KEY = 'heroes-goonk.battle-loss-estimates'
let movementFallback = false
let spellFallback = false
let lossesFallback = true

const available = <StorageType extends PreferenceReader>(
  storage: StorageType | null | undefined,
): StorageType | Storage | null | undefined =>
  storage ?? globalThis.localStorage

function store(
  key: string,
  value: string,
  storage: PreferenceStorage | null | undefined,
): void {
  try {
    available(storage)?.setItem(key, value)
  } catch {
    return
  }
}

export function defaultBattleView(
  storage?: PreferenceReader | null,
): BattleView {
  try {
    return available(storage)?.getItem(viewKey) === 'vertical'
      ? 'vertical'
      : 'classic'
  } catch {
    return 'classic'
  }
}

export function setDefaultBattleView(
  value: unknown,
  storage?: PreferenceStorage | null,
): BattleView {
  const view = value === 'vertical' ? 'vertical' : 'classic'
  store(viewKey, view, storage)

  return view
}

export function battleOneClick(storage?: PreferenceReader | null): boolean {
  try {
    return available(storage)?.getItem(movementKey) === 'true'
  } catch {
    return movementFallback
  }
}

export function setBattleOneClick(
  value: unknown,
  storage?: PreferenceStorage | null,
): boolean {
  movementFallback = !!value
  store(movementKey, String(movementFallback), storage)
  globalThis.dispatchEvent?.(new Event('goonk-battle-click-preference'))

  return movementFallback
}

export function spellOneClick(storage?: PreferenceReader | null): boolean {
  try {
    return available(storage)?.getItem(spellKey) === 'true'
  } catch {
    return spellFallback
  }
}

export function setSpellOneClick(
  value: unknown,
  storage?: PreferenceStorage | null,
): boolean {
  spellFallback = !!value
  store(spellKey, String(spellFallback), storage)

  return spellFallback
}

export function battleLossEstimates(
  storage?: PreferenceReader | null,
): boolean {
  try {
    const target = available(storage)

    return target
      ? target.getItem(BATTLE_LOSS_PREFERENCE_KEY) !== 'false'
      : lossesFallback
  } catch {
    return lossesFallback
  }
}

export function setBattleLossEstimates(
  value: unknown,
  storage?: PreferenceStorage | null,
): boolean {
  lossesFallback = !!value
  store(BATTLE_LOSS_PREFERENCE_KEY, String(lossesFallback), storage)
  globalThis.dispatchEvent?.(new Event('goonk-battle-loss-preference'))

  return lossesFallback
}
