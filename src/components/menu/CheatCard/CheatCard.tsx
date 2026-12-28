import {
  Box,
  Button,
  Paper,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CheatCardProps } from './CheatCard.types'

export function CheatCard({
  cheatId,
  title,
  help,
  code,
  applyLabel,
  obstacle,
  onApply,
}: CheatCardProps): ReactNode {
  const command = `${applyLabel} : ${title}`

  return (
    <Paper component="article" variant="outlined" className="game-cheat">
      <Typography component="h3" variant="h3">
        {title}
      </Typography>
      <Typography component="p" variant="body2">
        {help}
      </Typography>
      <Box component="code">{code}</Box>
      <Button
        type="button"
        variant="outlined"
        className="ui-button"
        data-ui-variant="tonal"
        data-cheat={cheatId}
        aria-label={obstacle === null ? command : `${command}. ${obstacle}`}
        disabled={obstacle !== null}
        onClick={onApply}
      >
        {obstacle ?? applyLabel}
      </Button>
    </Paper>
  )
}
