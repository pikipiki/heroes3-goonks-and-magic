import { useId } from 'react'
import { DialogHeader } from '../../../components/layout/DialogHeader/DialogHeader'
import { PlayerNameField } from '../../../components/online/PlayerNameField/PlayerNameField'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode, SubmitEvent } from 'react'
import type { OnlineLoginContainerProps } from './OnlineLoginContainer.types'

const CLOSE_ATTRIBUTES = { 'data-close': true }

export function OnlineLoginContainer({
  state,
  rename,
  connect,
  leave,
}: OnlineLoginContainerProps): ReactNode {
  const translate = useTranslation()
  const titleId = useId()
  const { login, playerName, submitting } = useSource(state)
  const isPending = submitting || login.onlinePending === true

  function submit(event: SubmitEvent): void {
    event.preventDefault()
    connect()
  }

  return (
    <Box component="form" className="ui-screen-layout" onSubmit={submit}>
      <DialogHeader
        title={translate('onlineLogin.title')}
        titleId={titleId}
        closeLabel={translate('common.close')}
        closeDisabled={isPending}
        closeAttributes={CLOSE_ATTRIBUTES}
        onClose={leave}
      />
      <Box className="ui-screen-content online-login-content">
        <Typography component="p" variant="body2">
          {translate('onlineLogin.hint')}
        </Typography>
        {!login.onlineHasAccount && (
          <PlayerNameField
            label={translate('onlineLogin.playerName')}
            rule={translate('onlineLogin.nameRule')}
            value={playerName}
            disabled={isPending}
            onChange={rename}
          />
        )}
        <Typography
          component="p"
          variant="body2"
          role="status"
          aria-live="polite"
        >
          {login.onlineStatus}
        </Typography>
      </Box>
      <Stack
        component="footer"
        className="ui-action-dock"
        direction="row"
        spacing={1}
        useFlexGap
      >
        <Button
          type="submit"
          variant="contained"
          className="primary ui-button"
          data-ui-variant="filled"
          aria-busy={isPending}
          disabled={isPending}
        >
          {translate(
            isPending ? 'onlineLogin.connecting' : 'onlineLogin.connect',
          )}
        </Button>
      </Stack>
    </Box>
  )
}
