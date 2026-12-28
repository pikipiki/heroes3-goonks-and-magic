import { MenuButton } from '../../../components/menu/MenuButton/MenuButton'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Stack,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { NewGameContainerProps } from './NewGameContainer.types'

const CONTENT_SPACING = 2

export function NewGameContainer({
  leaving,
  onConfirm,
}: NewGameContainerProps): ReactNode {
  const translate = useTranslation()

  return (
    <Stack
      component="section"
      spacing={CONTENT_SPACING}
      useFlexGap
      className="ui-form-stack"
    >
      <Typography component="h3" variant="h3">
        {translate('newGame.title')}
      </Typography>
      <Typography component="p" variant="body2">
        {translate('newGame.help')}
      </Typography>
      <Box className="menu-confirm-actions ui-action-group">
        <MenuButton
          name="confirm-new-game"
          label={translate('newGame.confirm')}
          busy={leaving}
          disabled={leaving}
          onPress={onConfirm}
        />
      </Box>
    </Stack>
  )
}
