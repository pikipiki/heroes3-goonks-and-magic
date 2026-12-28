import { Box, Typography } from '../../../components/material/components.mjs'
import { PickerDialog } from '../../setup/PickerDialog/PickerDialog'
import { SearchField } from '../../setup/SearchField/SearchField'
import { ScenarioFilters } from '../ScenarioFilters/ScenarioFilters'
import type { ReactNode } from 'react'
import type { ScenarioPickerProps } from './ScenarioPicker.types'

export function ScenarioPicker({
  open,
  container,
  labels,
  search,
  filters,
  emptyMessage,
  children,
  onClose,
  onClosed,
}: ScenarioPickerProps): ReactNode {
  return (
    <PickerDialog
      open={open}
      container={container}
      labels={labels}
      onClose={onClose}
      onClosed={onClosed}
    >
      <SearchField {...search} />
      <ScenarioFilters {...filters} />
      <Box className="lobby-picker-grid" role="group" aria-label={labels.title}>
        {children}
      </Box>
      {emptyMessage && (
        <Typography
          component="p"
          variant="body2"
          className="lobby-picker-empty"
        >
          {emptyMessage}
        </Typography>
      )}
    </PickerDialog>
  )
}
