import { Box, Typography } from '../../../components/material/components.mjs'
import { SelectField } from '../../setup/SelectField/SelectField'
import type { ReactNode } from 'react'
import type { TownChoiceProps } from './TownChoice.types'

export function TownChoice({
  town,
  towns,
  label,
  onChoose,
}: TownChoiceProps): ReactNode {
  if (towns.length <= 1) {
    return (
      <Typography component="h3" variant="h3">
        {town.name}
      </Typography>
    )
  }

  return (
    <Box component="label" className="weekly-town">
      {label}
      <SelectField
        label={label}
        value={String(town.id)}
        choices={towns.map(({ id: townId, name }) => ({
          value: String(townId),
          label: name,
        }))}
        onChange={(chosen) => onChoose(Number(chosen))}
      />
    </Box>
  )
}
