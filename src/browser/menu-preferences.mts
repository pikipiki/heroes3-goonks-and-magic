import {
  battleLossEstimates,
  battleOneClick,
  defaultBattleView,
  setBattleLossEstimates,
  setBattleOneClick,
  setDefaultBattleView,
  setSpellOneClick,
  spellOneClick,
} from './battle-preferences.mjs'
import { mapTwoClicks, setMapTwoClicks } from './map-click-preferences.mjs'
import type { MenuPreferences } from './menu-preferences.types.mjs'

export function readMenuPreferences(): MenuPreferences {
  return {
    mapOneClick: !mapTwoClicks(),
    battleOneClick: battleOneClick(),
    spellOneClick: spellOneClick(),
    lossEstimates: battleLossEstimates(),
    battleView: defaultBattleView(),
  }
}

export function saveMenuPreferences(changes: Partial<MenuPreferences>): void {
  if (changes.mapOneClick !== undefined) {
    setMapTwoClicks(!changes.mapOneClick)
  }

  if (changes.battleOneClick !== undefined) {
    setBattleOneClick(changes.battleOneClick)
  }

  if (changes.spellOneClick !== undefined) {
    setSpellOneClick(changes.spellOneClick)
  }

  if (changes.lossEstimates !== undefined) {
    setBattleLossEstimates(changes.lossEstimates)
  }

  if (changes.battleView !== undefined) {
    setDefaultBattleView(changes.battleView)
  }
}
