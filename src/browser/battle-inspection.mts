import { describeCreaturePortrait } from './creature-portraits.mjs'
import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type {
  BattleInspectionAvailability,
  BattleInspectionEntryView,
  BattleInspectionGroupView,
  BattleInspectionState,
  BattleInspectionUnit,
  BattleInspectionView,
  BattlePortraitSource,
} from './battle-inspection.types.mjs'
import type { Language } from './locale-state.mjs'

export function canInspectBattle(state: BattleInspectionAvailability): boolean {
  const remainsManual = state.manualControl !== false && !state.autoCombat
  const canAct = Boolean(state.canAct || state.canEndTactics)

  return state.mode === 'battle' && remainsManual && canAct
}

export function inspectionUnits<Unit extends BattleInspectionUnit>(
  state: BattleInspectionState<Unit>,
): Unit[] {
  return (state.battleUnits ?? []).filter(isInspectableStack)
}

function isInspectableStack(unit: BattleInspectionUnit): boolean {
  const validStack = Number.isInteger(unit.stackId) && Number(unit.stackId) >= 0

  return validStack && Number(unit.count) > 0
}

function withoutPortraitSource(): undefined {
  return undefined
}

function inspectionEntry<Unit extends BattleInspectionUnit>(
  unit: Unit,
  language: Language,
  portraitSource: BattlePortraitSource<Unit>,
): BattleInspectionEntryView {
  const currentHealth = unit.currentHealth ?? unit.health ?? 0
  const maximumHealth = unit.maximumHealth ?? unit.health ?? 0
  const healthUnit = readMessage('battleInspection.health', language)
  const summary = `× ${unit.count} · ${currentHealth}/${maximumHealth} ${healthUnit}`
  const artwork = describeCreaturePortrait(unit, portraitSource(unit))
  const stackId = Number(unit.stackId)
  const name = String(unit.name ?? '')

  return { stackId, name, summary, artwork }
}

function inspectionGroup<Unit extends BattleInspectionUnit>(
  units: readonly Unit[],
  enemy: boolean,
  language: Language,
  portraitSource: BattlePortraitSource<Unit>,
): BattleInspectionGroupView {
  const titleKey = enemy
    ? 'battleInspection.enemies'
    : 'battleInspection.allies'
  const title = readMessage(titleKey, language)
  const roster = units.filter((unit) => Boolean(unit.enemy) === enemy)
  const entries = roster.map((unit) =>
    inspectionEntry(unit, language, portraitSource),
  )

  return { title, entries }
}

export function describeBattleInspection<Unit extends BattleInspectionUnit>(
  state: BattleInspectionState<Unit>,
  portraitSource: BattlePortraitSource<Unit> = withoutPortraitSource,
): BattleInspectionView {
  const language = getLanguage()
  const units = inspectionUnits(state)
  const canInspect = canInspectBattle(state)
  const helpKey = canInspect
    ? 'battleInspection.readyHelp'
    : 'battleInspection.waitingHelp'
  const helpText = readMessage(helpKey, language)
  const inspectLabel = readMessage('battleInspection.details', language)
  const groups = [false, true].map((enemy) =>
    inspectionGroup(units, enemy, language, portraitSource),
  )

  return { helpText, inspectLabel, canInspect, groups }
}
