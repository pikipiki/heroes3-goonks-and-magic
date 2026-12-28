import { Box, Button } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { BatchActionsProps } from './BatchActions.types'

export function BatchActions({
  primary: { label, busy },
  cancelLabel,
  onPrimary,
  onCancel,
}: BatchActionsProps): ReactNode {
  return (
    <Box
      component="footer"
      className="recruit-batch-actions ui-action-dock"
      data-ui-actions
    >
      <Button
        type="button"
        variant="contained"
        className="ui-button recruit-batch__confirm"
        data-ui-variant="tonal"
        aria-busy={busy}
        disabled={busy}
        onClick={onPrimary}
      >
        <Box component="span" className="ui-button-label">
          {label}
        </Box>
      </Button>
      {cancelLabel && (
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          onClick={onCancel}
        >
          <Box component="span" className="ui-button-label">
            {cancelLabel}
          </Box>
        </Button>
      )}
    </Box>
  )
}
