import { useId } from 'react'
import { useSource } from '../../../hooks/useSource'
import { readMessage } from '../../../i18n/messages'
import {
  Box,
  Button,
  InputBase,
  Typography,
} from '../../../components/material/components.mjs'
import { useHostedJoinForm } from './useHostedJoinForm'
import type { ReactNode } from 'react'
import type { MessageKey } from '../../../i18n/messages'
import type {
  HostedCodeKindsProps,
  HostedJoinCodeFieldProps,
  HostedJoinFormProps,
} from './HostedJoinForm.types'

const INVITATION_PLACEHOLDER = 'XXXX'

function HostedCodeKinds({
  language,
  invitation,
  blocked,
  chooseInvitation,
  choosePersonal,
}: HostedCodeKindsProps): ReactNode {
  return (
    <Box
      className="hosted-match-actions hosted-code-kinds"
      role="group"
      aria-label={readMessage('hostedJoin.codeType', language)}
    >
      <Button
        type="button"
        className="ui-button"
        data-direct-press="true"
        data-code-kind="invite"
        aria-pressed={invitation}
        disabled={blocked}
        onClick={chooseInvitation}
      >
        {readMessage('hostedJoin.invitation', language)}
      </Button>
      <Button
        type="button"
        className="ui-button"
        data-direct-press="true"
        data-code-kind="personal"
        aria-pressed={!invitation}
        disabled={blocked}
        onClick={choosePersonal}
      >
        {readMessage('hostedJoin.personal', language)}
      </Button>
    </Box>
  )
}

function issueMessageKey(errorKey: string, invitation: boolean): MessageKey {
  if (errorKey === 'hostedJoin.matchNumber') {
    return 'hostedJoin.matchNumber'
  }

  return invitation
    ? 'hostedJoin.invalidInvitation'
    : 'hostedJoin.invalidPersonalCode'
}

function HostedJoinCodeField({
  language,
  invitation,
  blocked,
  bindings: { name, value, errorKey, captureInput, updateCode, blurField },
}: HostedJoinCodeFieldProps): ReactNode {
  const descriptionId = useId()
  const errorId = useId()
  const error =
    errorKey === undefined
      ? undefined
      : readMessage(issueMessageKey(errorKey, invitation), language)
  const label = readMessage(
    invitation ? 'hostedJoin.invitationCode' : 'hostedJoin.personalCode',
    language,
  )
  const help = readMessage(
    invitation ? 'hostedJoin.invitationHelp' : 'hostedJoin.personalHelp',
    language,
  )
  const inputType = invitation ? 'text' : 'password'
  const placeholder = invitation
    ? INVITATION_PLACEHOLDER
    : readMessage('hostedJoin.pastePersonalCode', language)
  const describedBy = error ? `${descriptionId} ${errorId}` : descriptionId
  const inputAttributes = {
    'aria-describedby': describedBy,
    'aria-invalid': error !== undefined || undefined,
    'data-hosted-seat-code': true,
    autoCorrect: 'off',
    autoCapitalize: 'none',
    spellCheck: false,
  }

  return (
    <>
      <Box component="label">
        <Box component="span">{label}</Box>
        <InputBase
          name={name}
          className="ui-native-input-root"
          disableInjectingGlobalStyles
          type={inputType}
          value={value}
          onChange={updateCode}
          onBlur={blurField}
          inputRef={captureInput}
          placeholder={placeholder}
          autoComplete="off"
          disabled={blocked}
          slotProps={{ input: inputAttributes }}
        />
      </Box>
      <Box component="p" id={descriptionId}>
        {help}
      </Box>
      {error && (
        <Typography component="p" id={errorId} role="alert" color="error">
          {error}
        </Typography>
      )}
    </>
  )
}

export function HostedJoinForm({ services }: HostedJoinFormProps): ReactNode {
  const { language } = services
  const { kind, pending } = useSource(services.state)
  const bindings = useHostedJoinForm(services)
  const { chooseInvitation, choosePersonal, submit, validating } = bindings
  const blocked = pending || validating
  const invitation = kind === 'invite'
  const submitLabel = readMessage(
    invitation ? 'hostedJoin.joinGame' : 'hostedJoin.resumeSeat',
    language,
  )

  return (
    <Box
      className="hosted-match-settings"
      component="form"
      noValidate
      onSubmit={submit}
    >
      <HostedCodeKinds
        language={language}
        invitation={invitation}
        blocked={blocked}
        chooseInvitation={chooseInvitation}
        choosePersonal={choosePersonal}
      />
      <HostedJoinCodeField
        language={language}
        invitation={invitation}
        blocked={pending}
        bindings={bindings}
      />
      <Box className="hosted-match-actions">
        <Button
          type="submit"
          data-direct-press="true"
          data-hosted-play
          disabled={blocked}
        >
          {submitLabel}
        </Button>
      </Box>
    </Box>
  )
}
