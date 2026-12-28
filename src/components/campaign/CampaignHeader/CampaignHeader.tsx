import {
  Box,
  Button,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CampaignHeaderProps } from './CampaignHeader.types'

export function CampaignHeader({
  eyebrow,
  title,
  closeLabel,
  onClose,
}: CampaignHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="ui-screen-header"
    >
      <Box>
        <Box component="small">{eyebrow}</Box>
        <Typography component="h1" variant="h1">
          {title}
        </Typography>
      </Box>
      {onClose && (
        <Button
          type="button"
          className="ui-header-close-control ui-icon-button"
          aria-label={closeLabel}
          onClick={onClose}
        >
          ✕
        </Button>
      )}
    </Toolbar>
  )
}
