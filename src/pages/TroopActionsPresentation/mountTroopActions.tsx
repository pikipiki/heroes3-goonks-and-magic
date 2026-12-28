import { TroopActionChoiceCopy } from '../../components/hero/TroopActionChoiceCopy/TroopActionChoiceCopy'
import { TroopActionsStatus } from '../../components/hero/TroopActionsStatus/TroopActionsStatus'
import { TroopDismissConfirmation } from '../../components/hero/TroopDismissConfirmation/TroopDismissConfirmation'
import {
  Box,
  Button,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from '../../components/material/components.mjs'
import {
  disposeMaterialRoot,
  NativeButton,
  renderNativeSnapshot,
} from '../../providers/material/runtime.mjs'

import type { ReactNode } from 'react'
import type { ButtonProps } from '@mui/material/Button'
import type { TroopActionsDisplay } from './mountTroopActions.types'

const CHOICE_ART = {
  leave: './web/h3-theme/troop-leave.svg',
  dismiss: './web/h3-theme/troop-dismiss.svg',
}

function NativeActionButton({ children, ...props }: ButtonProps): ReactNode {
  return <NativeButton component={Button} props={props} children={[children]} />
}

function troopChoices({
  leaveChoice,
  dismissChoice,
  lastStackNote,
  leaveNote,
}: TroopActionsDisplay): ReactNode {
  return (
    <>
      <Box className="troop-action-choices">
        <NativeActionButton
          data-mui-component="Button"
          data-troop-action="leave"
          variant="outlined"
          disabled={leaveChoice.disabled}
        >
          <Box component="img" src={CHOICE_ART.leave} alt="" />
          <TroopActionChoiceCopy
            title={leaveChoice.title}
            description={leaveChoice.description}
          />
        </NativeActionButton>
        <NativeActionButton
          data-mui-component="Button"
          data-troop-action="dismiss"
          variant="outlined"
          disabled={dismissChoice.disabled}
        >
          <Box component="img" src={CHOICE_ART.dismiss} alt="" />
          <TroopActionChoiceCopy
            title={dismissChoice.title}
            description={dismissChoice.description}
          />
        </NativeActionButton>
      </Box>
      {lastStackNote === null ? null : (
        <Typography component="p" variant="body2">
          {lastStackNote}
        </Typography>
      )}
      {leaveNote === null ? null : (
        <Typography component="p" variant="body2">
          {leaveNote}
        </Typography>
      )}
    </>
  )
}

function actionsFooter({
  confirmation,
  statusMessage,
  confirmLabel,
  confirmDisabled,
  backLabel,
  pending,
}: TroopActionsDisplay): ReactNode {
  const confirmButton =
    confirmation === null ? null : (
      <NativeActionButton
        data-mui-component="Button"
        data-troop-action="confirm"
        variant="contained"
        className="primary"
        disabled={confirmDisabled}
      >
        {confirmLabel}
      </NativeActionButton>
    )

  return (
    <Stack
      component="footer"
      direction="row"
      spacing={1}
      useFlexGap
      data-ui-source-dock="true"
    >
      <TroopActionsStatus message={statusMessage} />
      {confirmButton}
      <NativeActionButton
        data-mui-component="Button"
        data-troop-action="back"
        variant="outlined"
        disabled={pending}
      >
        {backLabel}
      </NativeActionButton>
    </Stack>
  )
}

export function paintTroopActions(
  host: Element,
  view: TroopActionsDisplay,
): void {
  const { title, unitLabel, armyName, confirmation } = view
  const body =
    confirmation === null ? (
      troopChoices(view)
    ) : (
      <TroopDismissConfirmation {...confirmation} />
    )

  disposeMaterialRoot(host)
  renderNativeSnapshot(
    host,
    <>
      <Toolbar
        component="header"
        className="ui-screen-header"
        disableGutters
        variant="dense"
      >
        <Box className="ui-heading">
          <Typography component="h2" variant="h2" id="troop-actions-title">
            {title}
          </Typography>
        </Box>
      </Toolbar>
      <Box className="progression-scroll">
        <Paper
          component="article"
          className="troop-action-unit"
          variant="outlined"
        >
          <Box>
            <Typography component="h3" variant="h3">
              {unitLabel}
            </Typography>
            <Typography component="p" variant="body2">
              {armyName}
            </Typography>
          </Box>
        </Paper>
        {body}
      </Box>
      {actionsFooter(view)}
    </>,
  )
}
