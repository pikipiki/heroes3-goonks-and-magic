import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TroopDismissConfirmationProps } from './TroopDismissConfirmation.types'

export function TroopDismissConfirmation({
  title,
  body,
}: TroopDismissConfirmationProps): ReactNode {
  return (
    <>
      <Typography component="h3" variant="h3">
        {title}
      </Typography>
      <Typography component="p" variant="body2">
        {body}
      </Typography>
    </>
  )
}
