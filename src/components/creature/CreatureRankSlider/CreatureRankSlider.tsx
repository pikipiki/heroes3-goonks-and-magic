import { Slider } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { CreatureRankSliderProps } from './CreatureRankSlider.types'

export function CreatureRankSlider({
  accessibleLabel,
  rank,
  maximumRank,
  onRankChange,
}: CreatureRankSliderProps): ReactNode {
  const marks = Array.from({ length: maximumRank + 1 }, (_entry, level) => ({
    value: level,
    label: String(level),
  }))

  function changeRank(_event: Event, level: number): void {
    onRankChange(level)
  }

  return (
    <Slider
      aria-label={accessibleLabel}
      className="ui-native-slider creature-rank__slider"
      min={0}
      max={maximumRank}
      step={1}
      value={rank}
      marks={marks}
      onChange={changeRank}
    />
  )
}
