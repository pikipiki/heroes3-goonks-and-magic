import {
  Box,
  MenuItem,
  Select,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SelectFieldProps } from './SelectField.types'

export function SelectField({
  label,
  choices,
  value,
  disabled = false,
  onEnter,
  onLeave,
  onChange,
}: SelectFieldProps): ReactNode {
  return (
    <Box component="span" className="material-select-host">
      <Select
        className="material-select-trigger"
        disabled={disabled}
        displayEmpty
        fullWidth
        inputProps={{ 'aria-label': label }}
        value={value}
        onFocus={onEnter}
        onBlur={onLeave}
        onChange={({ target }) => onChange(target.value)}
      >
        {choices.map((choice) => (
          <MenuItem
            key={choice.value}
            value={choice.value}
            disabled={choice.disabled ?? false}
          >
            {choice.isProperName ? (
              <bdi translate="no">{choice.label}</bdi>
            ) : (
              choice.label
            )}
          </MenuItem>
        ))}
      </Select>
    </Box>
  )
}
