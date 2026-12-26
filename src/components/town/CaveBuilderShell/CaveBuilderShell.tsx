import { useId } from 'react'
import { useLanguage } from '../../../hooks/useLanguage'
import { useSource } from '../../../hooks/useSource'
import { useTranslation } from '../../../hooks/useTranslation'
import {
  Box,
  Button,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from '../../../ui/components.mjs'
import { CaveBuilderIntactOffers } from '../CaveBuilderIntactOffers/CaveBuilderIntactOffers'

import type { ReactNode } from 'react'
import type { CaveBuilderShellProps } from './CaveBuilderShell.types'

const CLOSE_GLYPH = '✕'

export function CaveBuilderShell({
  state,
  attachBody,
  translateStatus,
  onChoose,
  onClose,
  onConfirm,
}: CaveBuilderShellProps): ReactNode {
  const titleId = useId()
  const translate = useTranslation()
  const language = useLanguage()
  const { status, canConfirm, intactView, selectedIndex } = useSource(state)

  return (
    <>
      <Toolbar
        component="header"
        variant="dense"
        disableGutters
        className="ui-screen-header"
      >
        <Typography id={titleId} component="h2" variant="h2">
          {translate('caveBuilder.open')}
        </Typography>
        <IconButton
          type="button"
          className="ui-header-close-control ui-icon-button"
          data-builder-close
          data-mui-component="IconButton"
          aria-label={translate('common.close')}
          onClick={onClose}
        >
          {CLOSE_GLYPH}
        </IconButton>
      </Toolbar>
      <Box className="builder-scroll" ref={intactView ? undefined : attachBody}>
        {intactView ? (
          <CaveBuilderIntactOffers
            view={intactView}
            selectedIndex={selectedIndex}
            translateNative={translateStatus}
            onChoose={onChoose}
          />
        ) : null}
      </Box>
      <Stack
        component="footer"
        direction="row"
        spacing={1}
        useFlexGap
        className="ui-action-dock"
        data-ui-actions
      >
        <Typography component="p" variant="body2" role="status">
          {translateStatus(status, language)}
        </Typography>
        <Button
          type="button"
          variant="outlined"
          className="ui-button"
          data-ui-variant="tonal"
          data-builder-confirm
          data-mui-component="Button"
          disabled={!canConfirm}
          onClick={onConfirm}
        >
          {translate('caveBuilder.confirm')}
        </Button>
      </Stack>
    </>
  )
}
