import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { CampaignInterludeProps } from './CampaignInterlude.types'

export function CampaignInterlude({
  videoLabel,
  title,
  help,
}: CampaignInterludeProps): ReactNode {
  return (
    <Box className="campaign-interlude ui-screen-content">
      {videoLabel && (
        <Box
          component="canvas"
          className="campaign-video"
          aria-label={videoLabel}
        />
      )}
      {title && (
        <Typography component="h2" variant="h2">
          {title}
        </Typography>
      )}
      <Typography component="p" variant="body2">
        {help}
      </Typography>
    </Box>
  )
}
