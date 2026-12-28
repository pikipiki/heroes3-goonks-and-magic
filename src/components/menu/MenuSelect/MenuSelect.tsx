import { Box } from '../../../components/material/components.mjs'
import { SelectField } from '../../setup/SelectField/SelectField'
import type { ReactNode } from 'react'
import type { MenuSelectProps } from './MenuSelect.types'

export function MenuSelect({
  className = '',
  ...field
}: MenuSelectProps): ReactNode {
  return (
    <Box component="label" className={`${className} setting-select`.trim()}>
      {field.label}
      <SelectField {...field} />
    </Box>
  )
}
