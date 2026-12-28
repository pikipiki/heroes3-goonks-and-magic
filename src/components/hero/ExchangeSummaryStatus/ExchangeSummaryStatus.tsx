import { Box, Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { ExchangeSummaryStatusProps } from './ExchangeSummaryStatus.types'

export function ExchangeSummaryStatus({
  titleLabel,
  descriptionLabel,
  route,
  statusLabel,
}: ExchangeSummaryStatusProps): ReactNode {
  return (
    <Box className="exchange-summary" aria-live="polite" aria-atomic="true">
      {titleLabel !== undefined ? (
        <Typography component="h3" variant="h3">
          {titleLabel}
        </Typography>
      ) : null}
      {route}
      <Typography component="p" variant="body2">
        {statusLabel}
      </Typography>
      {descriptionLabel !== undefined ? (
        <Typography
          component="p"
          variant="body2"
          className="exchange-description"
        >
          {descriptionLabel}
        </Typography>
      ) : null}
    </Box>
  )
}
