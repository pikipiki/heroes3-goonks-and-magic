import { Typography } from '../../../components/material/components.mjs'

import type { ReactNode } from 'react'
import type { HostedMapLoadingNoticeProps } from './HostedMapLoadingNotice.types'

export function HostedMapLoadingNotice({
  message,
  loading,
}: HostedMapLoadingNoticeProps): ReactNode {
  const loadingClass = loading ? 'hosted-match-loading' : undefined

  return (
    <Typography
      component="p"
      variant="body2"
      role="status"
      data-picker-loading
      className={loadingClass}
    >
      {message}
    </Typography>
  )
}
