import { useId } from 'react'
import { Box, Button, Typography } from '../../../ui/components.mjs'
import type { ReactNode } from 'react'
import type { SetupChoiceCardProps } from './SetupChoiceCard.types'

const NOT_IN_TAB_ORDER = -1

export function SetupChoiceCard({
  title,
  summary,
  choice,
  hint,
  picture,
  busyMessage = null,
  disabled = false,
  cardRef,
  onOpen,
}: SetupChoiceCardProps): ReactNode {
  const titleId = useId()

  return (
    <Box
      component="section"
      ref={cardRef}
      tabIndex={NOT_IN_TAB_ORDER}
      className="lobby-setting"
      data-control="map"
      aria-labelledby={titleId}
      aria-busy={busyMessage !== null}
    >
      <Typography component="h3" variant="h3" id={titleId}>
        {title}
      </Typography>
      <Button
        type="button"
        className="lobby-choice-card ui-choice-tile"
        aria-haspopup="dialog"
        disabled={disabled}
        onClick={onOpen}
      >
        <Box
          component="img"
          className="lobby-map-emblem"
          src={picture}
          alt=""
        />
        <Box component="span">
          <Box component="small">{summary}</Box>
          <Box component="strong">{busyMessage ?? choice}</Box>
          <Box component="em">{hint}</Box>
        </Box>
      </Button>
    </Box>
  )
}
