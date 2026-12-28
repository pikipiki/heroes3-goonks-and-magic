import { useId } from 'react'
import { Box, InputBase } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { PlayerNameFieldProps } from './PlayerNameField.types'

const NAME_INPUT = {
  'data-online-name': true,
  autoCorrect: 'off',
  autoCapitalize: 'none',
  spellCheck: false,
  minLength: 4,
  maxLength: 20,
  pattern: '[A-Za-z0-9]+',
}

export function PlayerNameField({
  label,
  rule,
  value,
  disabled,
  onChange,
}: PlayerNameFieldProps): ReactNode {
  const ruleId = useId()

  return (
    <Box component="label">
      <Box component="span">{label}</Box>
      <InputBase
        type="text"
        name="player-name"
        className="ui-native-input-root"
        autoComplete="off"
        required
        disabled={disabled}
        slotProps={{ input: { ...NAME_INPUT, 'aria-describedby': ruleId } }}
        value={value}
        onChange={({ target }) => onChange(target.value)}
      />
      <Box component="small" id={ruleId}>
        {rule}
      </Box>
    </Box>
  )
}
