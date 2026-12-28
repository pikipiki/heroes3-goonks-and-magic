import {
  Box,
  Button,
  Toolbar,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SetupHeaderProps } from './SetupHeader.types'

const TOWN_PICTURE = './web/h3-theme/town-fort.png'

export function SetupHeader({
  eyebrow,
  title,
  selection,
  closeLabel,
  closeDisabled = false,
  onClose,
}: SetupHeaderProps): ReactNode {
  return (
    <Toolbar
      component="header"
      variant="dense"
      disableGutters
      className="lobby-intro ui-screen-header ui-rail-header"
    >
      <Box component="img" src={TOWN_PICTURE} alt="" />
      <Box>
        <Typography component="p" variant="body2" className="lobby-eyebrow">
          {eyebrow}
        </Typography>
        <Typography component="h1" variant="h1">
          {title}
        </Typography>
        <Typography
          component="p"
          variant="body2"
          id="lobby-choice"
          aria-live="polite"
        >
          {selection}
        </Typography>
      </Box>
      <Button
        type="button"
        className="ui-header-close-control ui-icon-button"
        aria-label={closeLabel}
        disabled={closeDisabled}
        onClick={onClose}
      >
        ✕
      </Button>
    </Toolbar>
  )
}
