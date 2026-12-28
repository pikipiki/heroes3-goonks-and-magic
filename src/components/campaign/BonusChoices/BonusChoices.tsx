import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { BonusChoicesProps } from './BonusChoices.types'

const PICTURE_WIDTH = 58
const PICTURE_HEIGHT = 64

export function BonusChoices({
  choices,
  chosen,
  onChoose,
}: BonusChoicesProps): ReactNode {
  return (
    <Box className="campaign-bonuses">
      {choices.map(({ id: bonusId, label }) => (
        <Button
          key={bonusId}
          type="button"
          className="ui-choice-tile"
          data-campaign-bonus={bonusId}
          aria-pressed={bonusId === chosen}
          onClick={() => onChoose(bonusId)}
        >
          <Box
            component="canvas"
            width={PICTURE_WIDTH}
            height={PICTURE_HEIGHT}
            data-campaign-bonus-preview={bonusId}
            aria-hidden
          />
          <Box component="span">{label}</Box>
        </Button>
      ))}
    </Box>
  )
}
