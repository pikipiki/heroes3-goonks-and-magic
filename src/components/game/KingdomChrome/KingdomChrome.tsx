import { Stack, Typography } from '../../../components/material/components.mjs'
import { ResourceStrip } from '../heroes-kit.mts'
import { useGameMessage, Action } from '../shared.js'
import type { ReactElement } from 'react'
import type { KingdomChromeProps } from './KingdomChrome.types'

export function KingdomChrome({
  resources,
  iconURL,
  labels,
  date,
  recruitLabel,
  onRecruits,
  modalOpen = false,
}: KingdomChromeProps): ReactElement {
  const translate = useGameMessage()

  return (
    <Stack
      component="header"
      className="gx-chrome"
      data-game-component="calendar"
      sx={{ gap: 1 }}
    >
      <ResourceStrip resources={resources} iconURL={iconURL} labels={labels} />
      <Stack
        direction="row"
        sx={{ gap: 1, alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="caption">{date}</Typography>
        <Action
          onClick={onRecruits}
          disabled={modalOpen}
          aria-label={translate('gameComponents.availableRecruits')}
        >
          {recruitLabel}
        </Action>
      </Stack>
    </Stack>
  )
}
