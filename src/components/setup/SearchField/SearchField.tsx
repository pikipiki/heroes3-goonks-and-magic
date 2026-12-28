import { Box, InputBase } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SearchFieldProps } from './SearchField.types'

export function SearchField({
  label,
  field,
  hint,
  value,
  onChange,
}: SearchFieldProps): ReactNode {
  return (
    <Box component="label" className="lobby-picker-search">
      {label}
      <InputBase
        type="search"
        className="ui-native-input-root"
        placeholder={hint}
        slotProps={{ input: { 'aria-label': field } }}
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
    </Box>
  )
}
