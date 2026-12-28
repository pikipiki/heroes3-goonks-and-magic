import {
  Box,
  Checkbox,
  FormControlLabel,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HillFortTroopProps } from './HillFortTroop.types'

const PICTURE_WIDTH = 58
const PICTURE_HEIGHT = 64

export function HillFortTroop({
  troop,
  price,
  onToggle,
}: HillFortTroopProps): ReactNode {
  const { slot, name, label, details, checked, disabled } = troop

  return (
    <FormControlLabel
      className={`hill-fort__troop${checked ? ' hill-fort__troop--checked' : ''}`}
      control={
        <Checkbox
          checked={checked}
          disabled={disabled}
          onChange={onToggle}
          slotProps={{ input: { 'aria-label': name } }}
        />
      }
      label={
        <Box component="span">
          <Box component="span" className="hill-fort__card">
            <Box
              component="canvas"
              width={PICTURE_WIDTH}
              height={PICTURE_HEIGHT}
              data-hill-fort-art={slot}
              aria-hidden
            />
            <Box component="span" className="hill-fort__identity">
              <Box component="strong">{label}</Box>
              <Box component="span">{details}</Box>
            </Box>
            {price ? (
              <Box component="span" className="hill-fort__price">
                {price}
              </Box>
            ) : null}
          </Box>
        </Box>
      }
    />
  )
}
