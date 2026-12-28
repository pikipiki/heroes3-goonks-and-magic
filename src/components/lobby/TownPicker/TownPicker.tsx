import { Box, Button } from '../../../components/material/components.mjs'
import { PickerDialog } from '../../setup/PickerDialog/PickerDialog'
import { TownArt } from '../TownArt/TownArt'
import type { ReactNode } from 'react'
import type { TownPickerProps } from './TownPicker.types'

export function TownPicker({
  open,
  container,
  labels,
  towns,
  chosen,
  onChoose,
  onClose,
  onClosed,
}: TownPickerProps): ReactNode {
  return (
    <PickerDialog
      open={open}
      container={container}
      kind="castle"
      labels={labels}
      onClose={onClose}
      onClosed={onClosed}
    >
      <Box className="lobby-picker-grid" role="group" aria-label={labels.title}>
        {towns.map((town) => (
          <Button
            key={town.id}
            type="button"
            className="ui-choice-tile"
            data-choice-value={town.id}
            aria-pressed={town.id === chosen}
            autoFocus={town.id === chosen}
            onClick={() => onChoose(town.id)}
          >
            <TownArt town={town} />
            <Box component="span" className="lobby-choice-name">
              {town.name}
            </Box>
            <Box component="span" className="lobby-choice-check" aria-hidden>
              {town.id === chosen && '✓'}
            </Box>
          </Button>
        ))}
      </Box>
    </PickerDialog>
  )
}
