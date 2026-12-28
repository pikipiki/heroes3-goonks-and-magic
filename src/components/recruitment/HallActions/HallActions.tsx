import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HallActionsProps } from './HallActions.types'

const ARROW = ' ›'

export function HallActions({
  purchase: { label, unlocks, disabled },
  detailsLabel,
  recruitAllLabel,
  canRecruitAll,
  onPurchase,
  onUnlock,
  onInspect,
  onRecruitAll,
}: HallActionsProps): ReactNode {
  return (
    <Box className="hall-actions ui-action-dock" data-ui-actions>
      <Button
        type="button"
        className="primary ui-button"
        data-ui-variant="filled"
        data-hall-buy={unlocks ? undefined : true}
        disabled={disabled}
        onClick={unlocks ? onUnlock : onPurchase}
      >
        {label}
        {unlocks && (
          <Box component="span" aria-hidden>
            {ARROW}
          </Box>
        )}
      </Button>
      <Button
        type="button"
        className="ui-button"
        data-ui-variant="tonal"
        onClick={onInspect}
      >
        {detailsLabel}
      </Button>
      <Button
        type="button"
        variant="contained"
        className="ui-button primary"
        data-ui-variant="filled"
        disabled={!canRecruitAll}
        onClick={onRecruitAll}
      >
        <Box component="span" className="ui-button-label">
          {recruitAllLabel}
        </Box>
      </Button>
    </Box>
  )
}
