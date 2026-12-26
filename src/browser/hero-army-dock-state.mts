import { cannotSplit } from './hero-army-markup.mjs'
import { heroOf, isOwned } from './hero-sheet-data.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import type { HeroSession, TroopUnit } from './hero-sheet-data.mjs'
import type {
  HeroArmyDockLabels,
  HeroArmyDockState,
  HeroArmySplitState,
} from '../components/hero/HeroArmyDock/HeroArmyDock.types'

function dockLabels(): HeroArmyDockLabels {
  const language = getLanguage()
  const equipment = readMessage('heroArmy.dock.equipment', language)
  const equipmentTitle = readMessage('heroArmy.dock.equipmentTitle', language)
  const manage = readMessage('heroArmy.dock.manage', language)
  const details = readMessage('heroArmy.dock.details', language)
  const detailsTitle = readMessage('heroArmy.dock.detailsTitle', language)
  const more = readMessage('heroArmy.dock.more', language)
  const moreAccessible = readMessage('heroArmy.dock.moreAccessible', language)
  const split = readMessage('heroArmy.split.label', language)
  const quantity = readMessage('heroArmy.split.quantity', language)
  const decrease = readMessage('heroArmy.split.decrease', language)
  const increase = readMessage('heroArmy.split.increase', language)

  return {
    equipment,
    equipmentTitle,
    manage,
    details,
    detailsTitle,
    more,
    moreAccessible,
    split,
    quantity,
    decrease,
    increase,
  }
}

function splitOf(
  session: HeroSession,
  selected: TroopUnit | null,
  revision: number,
): HeroArmySplitState | null {
  if (!session.splitActive || selected === null) {
    return null
  }

  const amount = session.splitAmount
  const maximum = selected.count - 1

  return { amount, maximum, revision }
}

export function describeHeroArmyDock(
  session: HeroSession,
  selected: TroopUnit | null,
  visible: boolean,
  revision: number,
): HeroArmyDockState {
  const labels = dockLabels()
  const showEquipment = Boolean(session.state.troopEquipment)
  const showManage = isOwned(heroOf(session))
  const canManage = Boolean(selected && session.state.turn)
  const canInspect = selected !== null
  const canSplit = !cannotSplit(session, selected)
  const split = splitOf(session, selected, revision)

  return {
    visible,
    showEquipment,
    showManage,
    canManage,
    canInspect,
    canSplit,
    split,
    labels,
  }
}
