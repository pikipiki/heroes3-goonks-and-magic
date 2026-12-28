import { useState, useRef } from 'react'
import {
  Stack,
  TextField,
  Alert,
} from '../../../components/material/components.mjs'
import { useGameMessage, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { CopyCodeFieldProps } from './CopyCodeField.types'

export function CopyCodeField({
  code,
  onCopy,
}: CopyCodeFieldProps): ReactElement {
  const translate = useGameMessage(),
    input = useRef<HTMLInputElement>(null),
    [state, setState] = useState('idle')

  async function copy(): Promise<void> {
    try {
      if (onCopy) {
        await onCopy(code)
      } else if (globalThis.navigator?.clipboard) {
        await navigator.clipboard.writeText(code)
      } else {
        throw Error('clipboard unavailable')
      }

      setState('copied')
    } catch {
      input.current?.focus()
      input.current?.select()
      setState('failed')
    }
  }

  return (
    <Stack data-game-component="copy" sx={{ gap: 1 }}>
      <TextField
        label={translate('hostedJoin.invitationCode')}
        value={code}
        inputRef={input}
        slotProps={{ input: { readOnly: true } }}
      />
      <Action
        onClick={() => {
          void copy()
        }}
      >
        {translate('gameComponents.copyCode')}
      </Action>
      {state !== 'idle' && (
        <Alert
          role="status"
          severity={state === 'copied' ? 'success' : 'warning'}
        >
          {state === 'copied'
            ? translate('gameComponents.codeCopied')
            : translate(
                'gameComponents.automaticCopyUnavailableSelectAndCopyTheCode',
              )}
        </Alert>
      )}
    </Stack>
  )
}
