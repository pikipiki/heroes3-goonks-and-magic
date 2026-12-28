import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import { recoveryMessage } from '../../../utils/recoveryMessage'
import type { ReactNode } from 'react'
import type { SessionRecoveryContainerProps } from './SessionRecoveryContainer.types'

export function SessionRecoveryContainer({
  state,
  dismiss,
}: SessionRecoveryContainerProps): ReactNode {
  const translate = useTranslation()
  const recovery = useSource(state)
  const { busy, phase, scenario, canDismiss, requiresReload } = recovery
  const isNamed = phase === 'ready' && Boolean(scenario)
  const canLeave = canDismiss && (busy || phase === 'failed')

  return (
    <>
      <Box className="session-recovery-content ui-screen-content">
        <Typography
          component="p"
          variant="body2"
          className="session-recovery-message"
          role="status"
          aria-live="polite"
          translate={isNamed ? 'no' : 'yes'}
        >
          {recoveryMessage(recovery, { translate })}
        </Typography>
      </Box>
      <Stack
        component="footer"
        direction="row"
        spacing={1}
        useFlexGap
        className="ui-action-dock"
        data-ui-source-dock="true"
        data-ui-actions
      >
        {canLeave && (
          <Button
            type="button"
            className="ui-button"
            data-ui-variant="tonal"
            onClick={dismiss}
          >
            {translate(
              requiresReload ? 'recovery.reload' : 'recovery.chooseAnother',
            )}
          </Button>
        )}
      </Stack>
    </>
  )
}
