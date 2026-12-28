import { Box } from '../../../components/material/components.mjs'
import { SelectField } from '../../setup/SelectField/SelectField'
import type { ReactNode } from 'react'
import type { DifficultyChoiceProps } from './DifficultyChoice.types'

export function DifficultyChoice({
  fixedLevel,
  ...field
}: DifficultyChoiceProps): ReactNode {
  return (
    <Box component="label">
      {field.label}
      {fixedLevel ? (
        <Box component="span">{fixedLevel}</Box>
      ) : (
        <SelectField {...field} />
      )}
    </Box>
  )
}
