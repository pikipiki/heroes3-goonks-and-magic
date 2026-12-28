import {
  Box,
  Button,
  InputBase,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { LotStepperProps } from './LotStepper.types'

export function LotStepper({
  choice: { shown, lots, max: limit, blocked },
  label,
  lessLabel,
  moreLabel,
  maxLabel,
  onChange,
  onType,
  onLeave,
}: LotStepperProps): ReactNode {
  return (
    <Box className="market-stepper ui-quantity-stepper">
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        aria-label={lessLabel}
        disabled={blocked || lots <= 1}
        onClick={() => onChange(lots - 1)}
      >
        −
      </Button>
      <InputBase
        type="number"
        className="ui-native-input-root"
        slotProps={{
          input: {
            'aria-label': label,
            inputMode: 'numeric',
            min: 1,
            max: Math.max(1, limit),
            step: 1,
          },
        }}
        disabled={blocked}
        value={shown}
        onChange={({ target }) => onType(target.value)}
        onBlur={onLeave}
      />
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        aria-label={moreLabel}
        disabled={blocked || lots >= limit}
        onClick={() => onChange(lots + 1)}
      >
        +
      </Button>
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        disabled={blocked || lots >= limit}
        onClick={() => onChange(limit)}
      >
        {maxLabel}
      </Button>
    </Box>
  )
}
