import {
  LinearProgress,
  Typography,
} from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { TemporaryBootStageProps } from './TemporaryBootStage.types'

export function TemporaryBootStage({
  stepLabel,
  title,
  detail,
  note,
  progressValue,
}: TemporaryBootStageProps): ReactNode {
  const progressVariant =
    progressValue === undefined ? 'indeterminate' : 'determinate'

  return (
    <>
      <small className="temporary-boot-step">{stepLabel}</small>
      <Typography component="p" variant="body2">
        {title}
      </Typography>
      <LinearProgress
        aria-label={title}
        variant={progressVariant}
        value={progressValue}
      />
      <Typography
        component="p"
        variant="body2"
        className="temporary-boot-detail"
        aria-live="polite"
      >
        {detail}
      </Typography>
      <small>{note}</small>
    </>
  )
}
