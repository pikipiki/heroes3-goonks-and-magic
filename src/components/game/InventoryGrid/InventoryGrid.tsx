import { Box } from '../../../components/material/components.mjs'
import { ChoiceTile } from '../heroes-kit.mts'
import { useGameMessage, Picture, Empty } from '../shared.js'
import type { ReactElement } from 'react'
import type { InventoryGridProps } from './InventoryGrid.types'

export function InventoryGrid({
  slots,
  selected,
  onSelect,
  label,
}: InventoryGridProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Box
      role="group"
      aria-label={label || translate('gameComponents.inventory')}
      className="gx-inventory-grid"
      data-game-component="inventory"
    >
      {slots.length ? (
        slots.map((slot, index) => (
          <ChoiceTile
            key={slot.id ?? index}
            name={slot.name || translate('heroArmy.slot.empty')}
            subtitle={slot.reason || slot.slotName}
            selected={selected === (slot.id ?? index)}
            disabled={!onSelect || slot.disabled}
            onClick={() => onSelect?.(slot.id ?? index)}
          >
            <Picture src={slot.image} alt="" size={40} />
          </ChoiceTile>
        ))
      ) : (
        <Empty />
      )}
    </Box>
  )
}
