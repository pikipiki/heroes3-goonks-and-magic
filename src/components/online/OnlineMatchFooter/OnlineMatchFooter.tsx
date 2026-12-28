import { Typography } from '../../../components/material/components.mjs'
import { OnlineRoomAction } from '../OnlineRoomEntry/OnlineRoomEntry'

import type { ReactElement } from 'react'
import type { OnlineMatchFooterProps } from './OnlineMatchFooter.types'

export function OnlineMatchFooter(props: OnlineMatchFooterProps): ReactElement {
  if (props.kind === 'waiting') {
    return (
      <Typography component="p" variant="body2">
        {props.label}
      </Typography>
    )
  }

  return (
    <OnlineRoomAction
      action="start"
      disabled={props.disabled}
      label={props.label}
      primary
    />
  )
}
