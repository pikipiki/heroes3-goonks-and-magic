import { Typography } from '../../../ui/components.mjs'

import type { ReactNode } from 'react'
import type { ScenarioFilterEmptyNoticeProps } from './ScenarioFilterEmptyNotice.types'

export function ScenarioFilterEmptyNotice({
  message,
}: ScenarioFilterEmptyNoticeProps): ReactNode {
  return (
    <Typography component="p" variant="body2" className="lobby-picker-empty">
      {message}
    </Typography>
  )
}
