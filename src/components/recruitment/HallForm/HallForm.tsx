import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HallFormProps } from './HallForm.types'

const LOCK = '🔒'

export function HallForm({
  form: { unitId, name, label, rank, locked, selected },
  price,
  lockLabel,
  attachPicture,
  onPress,
  onFocus,
}: HallFormProps): ReactNode {
  const hasName = name.trim().length > 0

  return (
    <Button
      type="button"
      className="hall-form ui-choice-tile"
      data-family-select={unitId}
      data-locked={locked || undefined}
      aria-pressed={selected}
      aria-description={label}
      onClick={() => onPress(unitId)}
      onFocus={() => onFocus(unitId)}
    >
      <Box
        component="span"
        className="hall-rank"
        aria-hidden={hasName || undefined}
      >
        {rank}
      </Box>
      <Box component="span" className="hall-art">
        <Box
          component="canvas"
          ref={attachPicture}
          data-hall-icon={unitId}
          data-hall-active={selected}
          aria-hidden
        />
      </Box>
      <Box component="span" className="hall-form-name">
        {name}
      </Box>
      <Box component="span" className="hall-quick-info">
        {locked ? (
          <Box component="span" className="hall-lock-mark">
            <Box component="span" aria-hidden>
              {LOCK}
            </Box>
            {` ${lockLabel}`}
          </Box>
        ) : (
          <Box component="span" className="hall-form-price">
            {price}
          </Box>
        )}
      </Box>
    </Button>
  )
}
