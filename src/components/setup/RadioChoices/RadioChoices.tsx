import {
  Box,
  FormControlLabel,
  Radio,
  RadioGroup,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { RadioChoice, RadioChoicesProps } from './RadioChoices.types'

const ICON_WIDTH = 60

const ICON_HEIGHT = 24

function RadioLabel({ label, icon }: RadioChoice): ReactNode {
  if (icon === undefined) {
    return (
      <Box component="span" className="ui-radio-label">
        {label}
      </Box>
    )
  }

  return (
    <Box component="span" className="ui-radio-label">
      <Box
        component="img"
        className="ui-radio-choice-icon"
        src={icon}
        alt=""
        width={ICON_WIDTH}
        height={ICON_HEIGHT}
      />
      <Box component="span">{label}</Box>
    </Box>
  )
}

export function RadioChoices({
  className,
  labelledBy,
  choices,
  value,
  disabled = false,
  onChoose,
}: RadioChoicesProps): ReactNode {
  return (
    <RadioGroup
      className={`ui-radio-choices ${className}`}
      aria-labelledby={labelledBy}
      value={value ?? ''}
      onChange={({ target }, chosen) => onChoose(Number(chosen), target)}
    >
      {choices.map((choice) => (
        <FormControlLabel
          key={choice.value}
          value={choice.value}
          disabled={disabled}
          control={<Radio />}
          label={
            <Box component="span">
              <RadioLabel {...choice} />
            </Box>
          }
        />
      ))}
    </RadioGroup>
  )
}
