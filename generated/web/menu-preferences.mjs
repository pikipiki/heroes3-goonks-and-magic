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
export function readMenuPreferences() {
  return {
    mapOneClick: !mapTwoClicks(),
    battleOneClick: battleOneClick(),
    spellOneClick: spellOneClick(),
    lossEstimates: battleLossEstimates(),
    battleView: defaultBattleView(),
  }
}
export function saveMenuPreferences(changes) {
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
