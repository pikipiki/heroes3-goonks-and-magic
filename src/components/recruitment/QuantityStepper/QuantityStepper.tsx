import {
  Box,
  Button,
  IconButton,
  InputBase,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { QuantityStepperProps } from './QuantityStepper.types'

export function QuantityStepper({
  quantity: { shown, amount, maximum, blocked },
  label,
  lessLabel,
  moreLabel,
  maxLabel,
  onChange,
  onType,
  onLeave,
}: QuantityStepperProps): ReactNode {
  return (
    <Box className="hall-quantity ui-quantity-stepper">
      <IconButton
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        aria-label={lessLabel}
        disabled={blocked}
        onClick={() => onChange(amount - 1)}
      >
        −
      </IconButton>
      <Box component="label" className="hall-number">
        <InputBase
          type="number"
          className="ui-native-input-root"
          slotProps={{
            input: {
              'aria-label': label,
              inputMode: 'numeric',
              min: 0,
              max: maximum,
            },
          }}
          disabled={blocked}
          value={shown}
          onChange={({ target }) => onType(target.value)}
          onBlur={onLeave}
        />
      </Box>
      <IconButton
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        aria-label={moreLabel}
        disabled={blocked}
        onClick={() => onChange(amount + 1)}
      >
        +
      </IconButton>
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        disabled={blocked}
        onClick={() => onChange(maximum)}
      >
        {maxLabel}
      </Button>
    </Box>
  )
}
