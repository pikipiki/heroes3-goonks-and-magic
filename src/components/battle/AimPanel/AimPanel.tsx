import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import './AimPanel.css'
import type { ReactNode } from 'react'
import type { AimPanelProps } from './AimPanel.types'

export function AimPanel({ labels, onStep }: AimPanelProps): ReactNode {
  const { title, losses, side, previous, next, cancel, attack } = labels

  return (
    <Box className="aim-panel" role="group" aria-label={title}>
      <Box aria-live="polite">
        <Typography component="p" variant="body2">
          {title}
        </Typography>
        {losses && (
          <Typography
            component="p"
            variant="body2"
            className="aim-panel__losses"
          >
            {losses}
          </Typography>
        )}
      </Box>
      {side && (
        <Box className="aim-panel__row">
          <Button
            type="button"
            className="ui-button"
            data-ui-variant="tonal"
            aria-label={previous}
            onClick={() => onStep(-1)}
          >
            ‹
          </Button>
          <Typography
            component="span"
            variant="body2"
            className="aim-panel__side"
            aria-live="polite"
          >
            {side}
          </Typography>
          <Button
            type="button"
            className="ui-button"
            data-ui-variant="tonal"
            aria-label={next}
            onClick={() => onStep(1)}
          >
            ›
          </Button>
        </Box>
      )}
      <Box className="aim-panel__row aim-panel__row--orders">
        <Button
          type="button"
          className="ui-button"
          data-ui="battle-aim-cancel"
          data-ui-variant="tonal"
        >
          {cancel}
        </Button>
        <Button
          type="button"
          variant="contained"
          className="primary ui-button"
          data-ui="battle-action"
          data-ui-variant="filled"
        >
          {attack}
        </Button>
      </Box>
    </Box>
  )
}
