import { Box } from '../../../components/material/components.mjs'
import { SelectField } from '../../setup/SelectField/SelectField'
import type { ReactNode } from 'react'
import type { KingdomFieldProps } from './KingdomField.types'

const NOBODY = ''

export function KingdomField({
  label,
  kingdoms,
  color,
  emptyChoice,
  onChoose,
}: KingdomFieldProps): ReactNode {
  const nobody = emptyChoice ? [{ value: NOBODY, label: emptyChoice }] : []

  const choices = kingdoms.map((kingdom) => ({
    value: String(kingdom.color),
    label: kingdom.name,
  }))

  return (
    <Box className="guild-player-field">
      <SelectField
        label={label}
        choices={[...nobody, ...choices]}
        value={color === null ? NOBODY : String(color)}
        disabled={kingdoms.length === 0}
        onChange={(value) => onChoose(value === NOBODY ? null : Number(value))}
      />
    </Box>
  )
}
