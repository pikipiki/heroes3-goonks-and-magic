import { creatureRankTabSelection } from '../../../browser/creature-rank-tab-selection.mjs'
import { VerticalTabs } from '../../../components/navigation/VerticalTabs/VerticalTabs'

import type { ReactNode } from 'react'
import type { CreatureRankViewTabsProps } from './CreatureRankViewTabs.types'

export function CreatureRankViewTabs({
  integrated,
  selectedView,
  label,
  detailLabel,
  radarLabel,
  onSelect,
}: CreatureRankViewTabsProps): ReactNode {
  const choices = creatureRankTabSelection(selectedView, integrated)

  if (choices.length === 0) {
    return null
  }

  const labels = { detail: detailLabel, radar: radarLabel }
  const items = choices.map((choice) => ({
    value: choice.key,
    label: labels[choice.key],
  }))

  function handleSelection(
    _event: unknown,
    nextView: typeof selectedView,
  ): void {
    onSelect(nextView)
  }

  return (
    <VerticalTabs<typeof selectedView>
      className="creature-rank__tabs"
      value={selectedView}
      onChange={handleSelection}
      label={label}
      orientation="responsive"
      items={items}
    />
  )
}
