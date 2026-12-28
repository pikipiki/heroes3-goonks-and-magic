import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HillFortQuoteProps } from './HillFortQuote.types'

export function HillFortQuote({
  heading,
  total,
  status,
}: HillFortQuoteProps): ReactNode {
  return (
    <Box className="hill-fort__quote" aria-live="polite">
      <Box className="hill-fort__total">
        <Box component="span">{heading}</Box>
        <Box component="span">{total}</Box>
      </Box>
      {status ? (
        <Typography component="p" variant="body2">
          {status}
        </Typography>
      ) : null}
    </Box>
  )
}
