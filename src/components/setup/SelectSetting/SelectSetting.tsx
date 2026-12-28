import { Box } from '../../../components/material/components.mjs'
import { SelectField } from '../SelectField/SelectField'
import type { ReactNode } from 'react'
import type { SelectFieldProps } from '../SelectField/SelectField.types'

export function SelectSetting(field: SelectFieldProps): ReactNode {
  return (
    <Box component="label">
      <Box component="span">{field.label}</Box>
      <SelectField {...field} />
    </Box>
  )
}
