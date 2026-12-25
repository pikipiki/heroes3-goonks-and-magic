import { Box, MenuItem, Select } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { SelectSettingProps } from './SelectSetting.types'

export function SelectSetting({
  label,
  choices,
  value,
  onChange,
}: SelectSettingProps): ReactNode {
  return (
    <Box component="label">
      <Box component="span">{label}</Box>
      <Box component="span" className="material-select-host">
        <Select
          className="material-select-trigger"
          displayEmpty
          fullWidth
          inputProps={{ 'aria-label': label }}
          value={value}
          onChange={({ target }) => onChange(target.value)}
        >
          {choices.map((choice) => (
            <MenuItem key={choice.value} value={choice.value}>
              {choice.label}
            </MenuItem>
          ))}
        </Select>
      </Box>
    </Box>
  )
}
