import { ClearConfirmation } from '../../../components/storage/ClearConfirmation/ClearConfirmation'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { ClearStorageContainerProps } from './ClearStorageContainer.types'

export function ClearStorageContainer({
  state,
  actions,
}: ClearStorageContainerProps): ReactNode {
  const translate = useTranslation()
  const { step, canClear, cancelled } = useSource(state)
  const isWaiting = step === 'waiting'

  return (
    <Box component="section">
      {isWaiting && (
        <Button
          type="button"
          className="ui-button"
          data-ui-variant="tonal"
          autoFocus={cancelled}
          disabled={!canClear}
          onClick={actions.requestClear}
        >
          {translate('storage.clear')}
        </Button>
      )}
      <Typography component="p" variant="body2">
        {translate('storage.clearHelp')}
      </Typography>
      {!isWaiting && (
        <ClearConfirmation
          question={translate('storage.clearQuestion')}
          promise={translate('storage.clearPromise')}
          confirmLabel={translate('storage.clearConfirm')}
          cancelLabel={translate('common.cancel')}
          disabled={step === 'clearing'}
          onConfirm={actions.clear}
          onCancel={actions.cancel}
        />
      )}
    </Box>
  )
}
