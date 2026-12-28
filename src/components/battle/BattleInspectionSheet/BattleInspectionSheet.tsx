import { Button, Typography } from '../../../components/material/components.mjs'

import type { ReactElement } from 'react'
import type {
  BattleInspectionEntry,
  BattleInspectionGroup,
  BattleInspectionSheetProps,
} from './BattleInspectionSheet.types'

function renderEntry(
  entry: BattleInspectionEntry,
  canInspect: boolean,
  inspectLabel: string,
): ReactElement {
  return (
    <Button
      key={entry.stackId}
      type="button"
      variant="outlined"
      data-mui-component="Button"
      data-inspect-stack={entry.stackId}
      disabled={!canInspect}
    >
      {entry.portrait}
      <strong>{entry.name}</strong>
      <span>{entry.summary}</span>
      <small>{inspectLabel}</small>
    </Button>
  )
}

function renderGroup(
  group: BattleInspectionGroup,
  canInspect: boolean,
  inspectLabel: string,
): ReactElement {
  return (
    <section className="battle-inspection-group" key={group.title}>
      <Typography component="h3" variant="h3">
        {group.title}
      </Typography>
      <div className="battle-inspection-roster">
        {group.entries.map((entry) =>
          renderEntry(entry, canInspect, inspectLabel),
        )}
      </div>
    </section>
  )
}

export function BattleInspectionSheet({
  helpText,
  inspectLabel,
  canInspect,
  groups,
}: BattleInspectionSheetProps): ReactElement {
  return (
    <>
      <Typography
        component="p"
        variant="body2"
        className="battle-inspection-help"
      >
        {helpText}
      </Typography>
      {groups.map((group) => renderGroup(group, canInspect, inspectLabel))}
    </>
  )
}
