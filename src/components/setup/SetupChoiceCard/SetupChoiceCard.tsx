import { useId } from 'react'
import { Box, Button } from '../../../components/material/components.mjs'
import { SetupSetting } from '../SetupSetting/SetupSetting'
import type { ReactNode } from 'react'
import type { SetupChoiceCardProps } from './SetupChoiceCard.types'

export function SetupChoiceCard({
  control = 'map',
  name,
  title,
  summary,
  choice,
  hint,
  picture,
  busyMessage = null,
  busy = false,
  opening = false,
  disabled = false,
  cardRef,
  onOpen,
}: SetupChoiceCardProps): ReactNode {
  const titleId = useId()

  return (
    <SetupSetting
      control={control}
      name={name}
      title={title}
      titleId={titleId}
      busy={busy || busyMessage !== null}
      settingRef={cardRef}
    >
      <Button
        type="button"
        className="lobby-choice-card ui-choice-tile"
        aria-haspopup="dialog"
        aria-busy={opening || undefined}
        disabled={disabled}
        onClick={onOpen}
      >
        {picture}
        <Box component="span">
          <Box component="small">{summary}</Box>
          <Box component="strong">{busyMessage ?? choice}</Box>
          <Box component="em">{hint}</Box>
        </Box>
      </Button>
    </SetupSetting>
  )
}
