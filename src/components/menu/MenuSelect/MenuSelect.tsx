import { Box, MenuItem, Select } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { MenuSelectProps } from './MenuSelect.types'

export function MenuSelect({
  label,
  choices,
  value,
  className = '',
  disabled = false,
  onEnter,
  onLeave,
  onChange,
}: MenuSelectProps): ReactNode {
  return (
    <Box component="label" className={`${className} setting-select`.trim()}>
      {label}
      <Box component="span" className="material-select-host">
        <Select
          className="material-select-trigger"
          displayEmpty
          fullWidth
          inputProps={{ 'aria-label': label }}
          value={value}
          disabled={disabled}
          onFocus={onEnter}
          onBlur={onLeave}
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
