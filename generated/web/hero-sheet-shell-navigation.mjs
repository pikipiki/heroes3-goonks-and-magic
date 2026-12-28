import { heroArmyOf, heroOf, isOwned } from './hero-sheet-data.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
export function activeHeroSheetTab(session) {
  const { tab: currentTab } = session
  const hero = heroOf(session)
  switch (currentTab) {
    case 'war-machines':
      return hero.warMachines ? currentTab : 'army'
    case 'sets':
      return hero.artifactSets?.length ? currentTab : 'worn'
    case 'army':
    case 'backpack':
    case 'skills':
    case 'henchman':
      return currentTab
    default:
      return 'worn'
  }
}
function tabChoice(value, label, disabled = false) {
  return { kind: 'tab', value, label, disabled }
}
function addWornOptions(choices, hero, turn, language) {
  if (hero.artifactSets?.length) {
    const label = readMessage('heroSheet.sets', language)
    choices.push(tabChoice('sets', label, Boolean(hero.picked)))
  }
  if (hero.canRebalanceSourceArtifacts) {
    const label = readMessage('heroSheet.rebalance', language)
    const hint = readMessage('heroSheet.rebalanceHint', language)
    const blocked = Boolean(hero.picked) || !turn
    const disabled = blocked || !isOwned(hero)
    choices.push({ kind: 'action', value: 'rebalance', label, hint, disabled })
  }
}
function addOptionalOptions(choices, hero, language) {
  if (hero.warMachines) {
    const label = readMessage('heroSheet.warMachines', language)
    choices.push(tabChoice('war-machines', label, Boolean(hero.picked)))
  }
  if (hero.henchman) {
    const label = readMessage('heroSheet.henchman', language)
    const disabled = Boolean(hero.picked) && !hero.henchman.canEquipHeldBanner
    choices.push(tabChoice('henchman', label, disabled))
  }
  if (isOwned(hero)) {
    const label = readMessage('heroSheet.classic', language)
    choices.push({ kind: 'action', value: 'classic', label, disabled: false })
  }
}
function occupiedTroop(troop) {
  const count = troop?.count ?? 0
  return count > 0
}
export function describeHeroSheetChoices(session, language) {
  const hero = heroOf(session)
  const holding = Boolean(hero.picked)
  const armyLabel = readMessage('heroSheet.army', language)
  const backpackLabel = readMessage('heroSheet.backpack', language)
  const wornLabel = readMessage('heroSheet.worn', language)
  const skillsLabel = readMessage('heroSheet.skills', language)
  const troops = heroArmyOf(session)?.slots ?? []
  const armyCount = troops.filter(occupiedTroop).length
  const backpackCount = hero.backpack?.filter(({ name }) => name).length ?? 0
  const choices = [
    tabChoice('army', `${armyLabel} · ${armyCount}`, holding),
    tabChoice('worn', wornLabel),
  ]
  addWornOptions(choices, hero, session.state.turn, language)
  choices.push(tabChoice('backpack', `${backpackLabel} · ${backpackCount}`))
  choices.push(tabChoice('skills', skillsLabel, holding))
  addOptionalOptions(choices, hero, language)
  return choices
}
export function findHeroSheetNavigationChoice(choices, value) {
  return choices.find((choice) => choice.value === value && !choice.disabled)
}
