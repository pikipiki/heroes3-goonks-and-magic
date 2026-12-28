import { Box, Typography } from '../../../components/material/components.mjs'
import { OnlineRoomAction } from '../OnlineRoomEntry/OnlineRoomEntry'

import type { ReactElement } from 'react'
import type { OnlineMatchRosterProps } from './OnlineMatchRoster.types'

export function OnlineMatchRoster({
  heading,
  names,
  waitingLabel,
  inviteLabel,
}: OnlineMatchRosterProps): ReactElement {
  return (
    <Box component="section">
      <Typography component="h3" variant="h3">
        {heading}
      </Typography>
      {names.length > 0 && (
        <Box component="ul">
          {names.map((name, nameIndex) => (
            <Box component="li" key={`${name}-${nameIndex}`}>
              {name}
            </Box>
          ))}
        </Box>
      )}
      {waitingLabel !== undefined && (
        <Typography component="p" variant="body2">
          {waitingLabel}
        </Typography>
      )}
      {inviteLabel !== undefined && (
        <OnlineRoomAction action="invite" label={inviteLabel} />
      )}
    </Box>
  )
}
