import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { ScenarioPickerEmptyNoticeProps } from './ScenarioPickerEmptyNotice.types'

export function ScenarioPickerEmptyNotice({
  message,
}: ScenarioPickerEmptyNoticeProps): ReactNode {
  return (
    <Typography component="p" variant="body2" className="lobby-picker-empty">
      {message}
    </Typography>
  )
}
