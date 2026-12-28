import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ProgressionOffersProps } from './ProgressionOffers.types'

const ICON_SIZE = 64

export function ProgressionOffers({
  offers,
  paintIcon,
  onChoose,
}: ProgressionOffersProps): ReactNode {
  return (
    <Box className="progression-offers">
      {offers.map(
        ({ index, label, icon, effects, selected, disabled, status }) => (
          <Button
            key={index}
            type="button"
            className="progression-offer ui-choice-tile"
            data-progression-choice={index}
            aria-pressed={selected}
            disabled={disabled}
            onClick={() => onChoose(index)}
          >
            {icon !== null && (
              <canvas
                ref={paintIcon}
                width={ICON_SIZE}
                height={ICON_SIZE}
                data-progression-icon={icon}
                aria-hidden
              />
            )}
            <span>{label}</span>
            {effects.length > 0 && (
              <span className="career-effects">
                {effects.map((effect) => (
                  <span key={effect}>{effect}</span>
                ))}
              </span>
            )}
            <strong className="progression-choice-status">{status}</strong>
          </Button>
        ),
      )}
    </Box>
  )
}
