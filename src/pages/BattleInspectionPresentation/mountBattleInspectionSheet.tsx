import { BattleInspectionSheet } from '../../components/battle/BattleInspectionSheet/BattleInspectionSheet'
import { CreaturePortrait } from '../../components/creature/CreaturePortrait/CreaturePortrait'
import { renderScreen } from '../../providers/material/runtime.mjs'

import type {
  BattleInspectionEntryView,
  BattleInspectionGroupView,
  BattleInspectionView,
} from '../../browser/battle-inspection.types.mjs'
import type {
  BattleInspectionEntry,
  BattleInspectionGroup,
} from '../../components/battle/BattleInspectionSheet/BattleInspectionSheet.types'

function renderEntry(
  view: BattleInspectionEntryView,
  paintCanvas: (canvas: HTMLCanvasElement) => void,
): BattleInspectionEntry {
  const { stackId, name, summary, artwork } = view
  const portrait = (
    <CreaturePortrait portrait={artwork} paintCanvas={paintCanvas} />
  )

  return { stackId, name, summary, portrait }
}

function renderGroup(
  group: BattleInspectionGroupView,
  paintCanvas: (canvas: HTMLCanvasElement) => void,
): BattleInspectionGroup {
  const { title } = group
  const entries = group.entries.map((entry) => renderEntry(entry, paintCanvas))

  return { title, entries }
}

export function showBattleInspectionSheet(
  host: Element,
  view: BattleInspectionView,
  paintCanvas: (canvas: HTMLCanvasElement) => void,
): void {
  const { helpText, inspectLabel, canInspect } = view
  const groups = view.groups.map((group) => renderGroup(group, paintCanvas))
  renderScreen(
    host,
    <BattleInspectionSheet
      helpText={helpText}
      inspectLabel={inspectLabel}
      canInspect={canInspect}
      groups={groups}
    />,
  )
}
