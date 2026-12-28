import {
  Stack,
  Typography,
  Chip,
  FormControlLabel,
  Checkbox,
} from '../../../components/material/components.mjs'
import { useGameMessage, SelectField } from '../shared.js'
import type { ReactElement } from 'react'
import type { RuleOptionRowProps } from './RuleOptionRow.types'

export function RuleOptionRow({
  label,
  description,
  checked,
  onChange,
  options,
  value,
  disabled = false,
  reason,
}: RuleOptionRowProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack data-game-component="rules" sx={{ gap: 0.5 }}>
      {options ? (
        <SelectField
          label={label}
          value={value}
          options={options}
          onChange={onChange}
          disabled={disabled}
        />
      ) : (
        <FormControlLabel
          control={
            <Checkbox
              checked={Boolean(checked)}
              disabled={disabled || !onChange}
              onChange={(event) => onChange?.(event.target.checked)}
            />
          }
          label={label}
        />
      )}
      <Typography variant="body2" color="text.secondary">
        {description}
      </Typography>
      {reason && (
        <Chip
          size="small"
          label={translate('buildingPrice.unavailable') + ' \xB7 ' + reason}
        />
      )}
    </Stack>
  )
}
