import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SetupFooterProps } from './SetupFooter.types'

export function SetupFooter({
  status,
  startLabel,
  startDisabled = false,
  onStart,
  children,
}: SetupFooterProps): ReactNode {
  return (
    <Stack component="footer" className="lobby-footer ui-action-dock">
      {children}
      <Typography
        component="p"
        variant="body2"
        className="lobby-status"
        aria-live="polite"
      >
        {status}
      </Typography>
      <Box>
        <Button
          type="button"
          variant="contained"
          className="ui-button primary"
          data-ui-variant="filled"
          data-start-game
          disabled={startDisabled}
          onClick={onStart}
        >
          {startLabel}
        </Button>
      </Box>
    </Stack>
  )
}
