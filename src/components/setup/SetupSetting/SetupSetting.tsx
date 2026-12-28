import { Box, Typography } from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { SetupSettingProps } from './SetupSetting.types'

const NOT_IN_TAB_ORDER = -1

export function SetupSetting({
  control,
  name,
  title,
  titleId,
  busy = false,
  settingRef,
  children,
}: SetupSettingProps): ReactNode {
  return (
    <Box
      component="section"
      ref={settingRef}
      tabIndex={NOT_IN_TAB_ORDER}
      className="lobby-setting"
      data-control={control}
      data-setting={name}
      aria-labelledby={titleId}
      aria-busy={busy}
    >
      <Typography component="h3" variant="h3" id={titleId}>
        {title}
      </Typography>
      {children}
    </Box>
  )
}
