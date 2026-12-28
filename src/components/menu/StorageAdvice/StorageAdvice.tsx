import { Fragment } from 'react'
import {
  Box,
  Link,
  Typography,
} from '../../../components/material/components.mjs'
import type { ReactNode } from 'react'
import type { StorageAdviceProps } from './StorageAdvice.types'

export function StorageAdvice({
  devices,
  notes,
  links,
}: StorageAdviceProps): ReactNode {
  return (
    <Box component="section" className="storage-help">
      {devices.map(({ device, steps }) => (
        <Typography key={device} component="p" variant="body2">
          <Box component="strong">{device}</Box>
          <br />
          {steps}
        </Typography>
      ))}
      {notes.map((note) => (
        <Typography key={note} component="p" variant="body2">
          {note}
        </Typography>
      ))}
      <Typography component="p" variant="body2">
        {links.map(({ label, address }, position) => (
          <Fragment key={address}>
            {position > 0 && ' · '}
            <Link
              href={address}
              target="_blank"
              rel="noopener"
              color="inherit"
              underline="hover"
            >
              {label}
            </Link>
          </Fragment>
        ))}
      </Typography>
    </Box>
  )
}
