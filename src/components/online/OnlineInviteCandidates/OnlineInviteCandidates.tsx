import { Box } from '../../../components/material/components.mjs'
import { OnlineRoomAction } from '../OnlineRoomEntry/OnlineRoomEntry'

import type { ReactElement } from 'react'

import type { OnlineInviteCandidatesProps } from './OnlineInviteCandidates.types'

export function OnlineInviteCandidates({
  candidates,
}: OnlineInviteCandidatesProps): ReactElement {
  return (
    <>
      {candidates.map((candidate) => {
        const rowKey = candidate.identifier ?? candidate.name
        const identifierProps =
          candidate.identifier === undefined
            ? {}
            : { identifier: candidate.identifier }

        return (
          <Box key={rowKey} data-invite-name={candidate.name}>
            <OnlineRoomAction
              action="send-invite"
              label={candidate.label}
              disabled={candidate.disabled}
              {...identifierProps}
            />
          </Box>
        )
      })}
    </>
  )
}
