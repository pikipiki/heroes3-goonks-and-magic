import { evolutionCardDisabled } from '../../../browser/evolution-card-disabled.mts'
import { evolutionDisplayTier } from '../../../browser/evolution-display-tier.mts'
import { Box } from '../../../components/material/components.mjs'
import { EvolutionCard } from '../heroes-kit.mts'
import { useGameMessage, Picture, Empty } from '../shared.js'
import type { ReactElement } from 'react'
import type { EvolutionPickerProps } from './EvolutionPicker.types'

export function EvolutionPicker({
  evolutions,
  selected,
  onSelect,
  label,
}: EvolutionPickerProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Box
      role="group"
      aria-label={label || translate('gameComponents.evolutions')}
      className="gx-evolution-grid"
      data-game-component="evolution-grid"
    >
      {!evolutions.length && <Empty />}
      {evolutions.map((evolution, index) => (
        <EvolutionCard
          key={evolution.id}
          name={evolution.name}
          tier={evolutionDisplayTier(evolution.tier, index)}
          selected={selected === evolution.id}
          disabled={evolutionCardDisabled(
            Boolean(onSelect),
            evolution.disabled,
          )}
          onClick={() => onSelect?.(evolution.id)}
        >
          {evolution.art || <Picture src={evolution.image} alt="" size={56} />}
        </EvolutionCard>
      ))}
    </Box>
  )
}
