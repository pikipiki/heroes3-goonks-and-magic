import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { HallFamilyProps } from './HallFamily.types'

export function HallFamily({
  title,
  stock,
  children,
}: HallFamilyProps): ReactNode {
  return (
    <Box component="section" className="hall-family">
      <Box className="hall-family-label">
        <Typography component="h3" variant="h3">
          {title}
        </Typography>
        <Box component="span">{stock}</Box>
      </Box>
      <Box className="hall-forms">{children}</Box>
    </Box>
  )
}
